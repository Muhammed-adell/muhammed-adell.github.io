/* Cash transfer planner, browser version of the TransferPlan VBA module (same rules).
   Priority: 1 same hotel other currency > 2 same hotel other bank (manual) > 3 same company > 4 company to company.
   All demo data is fictional. */
(function(){
  var STEP = {EGP: 50000, USD: 5000, EUR: 5000};

  var SAMPLE = {
    floor: 500000,
    rates: {USD: 50, EUR: 54},
    hotels: [
      {code:'PB', name:'Palm Bay',      company:'North'},
      {code:'CG', name:'Coral Gardens', company:'North'},
      {code:'SD', name:'Sand Dune',     company:'North'},
      {code:'BR', name:'Blue Reef',     company:'Delta'},
      {code:'LV', name:'Lagoon View',   company:'Delta'},
      {code:'SC', name:'Sunset Cove',   company:'Oasis'},
      {code:'MP', name:'Marina Point',  company:'Oasis'},
      {code:'GS', name:'Golden Sands',  company:'Oasis'},
      {code:'DR', name:'Desert Rose',   company:'Atlas'},
      {code:'RC', name:'Red Cliff',     company:'Atlas'}
    ],
    /* per bank: [availEGP, availUSD, availEUR, dutiesEGP] by hotel code */
    accounts: {
      'Bank A': {PB:[2300000,30000,0,3500000], CG:[2600000,4000,0,1800000], SD:[1900000,0,6000,1200000],
                 BR:[1500000,0,0,4500000], LV:[6800000,0,0,2300000], SC:[9600000,12000,0,1100000],
                 MP:[3100000,0,0,2300000], GS:[2800000,0,0,1900000], DR:[1300000,0,0,7300000], RC:[2500000,0,0,1000000]},
      'Bank B': {PB:[700000,0,0,0], BR:[1500000,0,0,0], SC:[1200000,0,0,400000],
                 MP:[900000,0,10000,600000], GS:[1100000,3000,0,300000], DR:[200000,0,0,0]}
    }
  };

  function plan(data){
    var floor = data.floor, rate = {EGP:1, USD:data.rates.USD, EUR:data.rates.EUR};
    var H = [];
    Object.keys(data.accounts).forEach(function(bank){
      var acc = data.accounts[bank];
      data.hotels.forEach(function(h){
        var a = acc[h.code]; if (!a) return;
        var free = a[0] - a[3];
        H.push({bank:bank, code:h.code, name:h.name, company:h.company, freeEGP:free, freeUSD:a[1], freeEUR:a[2],
                active: (a[0]||a[1]||a[2]||a[3]) ? true : false});
      });
    });
    var need = H.map(function(x){ return (x.active && x.freeEGP < floor) ? floor - x.freeEGP : 0; });
    var startNeed = need.slice();
    var cap = H.map(function(x,i){ return {EGP: need[i] > 0 ? 0 : Math.max(0, x.freeEGP - floor), USD: Math.max(0, x.freeUSD), EUR: Math.max(0, x.freeEUR)}; });
    function cand(i, j, lvl){
      if (lvl === 1) return j === i;
      if (lvl === 2) return H[j].code === H[i].code && H[j].bank !== H[i].bank && need[j] <= 0;
      if (lvl === 3) return j !== i && H[j].bank === H[i].bank && H[j].code !== H[i].code && H[j].company === H[i].company && need[j] <= 0;
      return j !== i && H[j].bank === H[i].bank && H[j].company !== H[i].company && need[j] <= 0;
    }
    function pick(i, lvl){
      var full = null, part = null, curs = ['EGP','USD','EUR'];
      for (var k = 0; k < 3; k++) {
        var cur = curs[k]; if (lvl === 1 && cur === 'EGP') continue;
        for (var j = 0; j < H.length; j++) {
          if (!cand(i, j, lvl) || cap[j][cur] < STEP[cur]) continue;
          var v = cap[j][cur] * rate[cur];
          if (v >= need[i]) { if (!full || (full.cur === cur && v > full.v)) { if (!full || full.cur === cur) full = {j:j, cur:cur, v:v}; } }
          else if (!part || v > part.v) part = {j:j, cur:cur, v:v};
        }
        if (full) break;
      }
      return full || part;
    }
    var lines = [];
    var order = H.map(function(_, i){ return i; }).sort(function(a, b){ return need[b] - need[a]; });
    order.forEach(function(i){
      for (var lvl = 1; lvl <= 4 && need[i] > 0; lvl++) {
        var guard = 0;
        while (need[i] > 0 && guard++ < 30) {
          var d = pick(i, lvl); if (!d) break;
          var st = STEP[d.cur], c = cap[d.j][d.cur];
          var amt = Math.ceil(need[i] / rate[d.cur] / st) * st;
          if (amt > c) amt = Math.floor(c / st) * st;
          if (amt <= 0) { cap[d.j][d.cur] = 0; continue; }
          var egp = amt * rate[d.cur];
          lines.push({bank:H[i].bank, level:lvl, from:H[d.j], cur:d.cur, amount:amt, to:H[i], egp:egp});
          cap[d.j][d.cur] -= amt; need[i] -= egp;
        }
      }
    });
    /* coverage after approved lines (level 2 = manual, counted as planned) */
    var after = H.map(function(x){ return x.freeEGP; });
    lines.forEach(function(l){
      var ti = H.indexOf(l.to), fi = H.indexOf(l.from);
      after[ti] += l.egp;
      if (l.cur === 'EGP') after[fi] -= l.amount;
    });
    function status(v, active){ if (!active) return 'none'; if (v < 0) return 'short'; if (v < floor) return 'low'; return 'ok'; }
    var rows = H.map(function(x, i){ return {bank:x.bank, code:x.code, name:x.name, company:x.company, before:x.freeEGP, after:after[i],
      sBefore: status(x.freeEGP, x.active), sAfter: status(after[i], x.active), gap: startNeed[i], left: Math.max(0, need[i])}; });
    var gapTotal = startNeed.reduce(function(a,b){return a+b;}, 0);
    var leftTotal = need.reduce(function(a,b){return a + Math.max(0,b);}, 0);
    return {lines:lines, rows:rows, kpi:{short: startNeed.filter(function(x){return x>0;}).length, gap:gapTotal, transfers:lines.length,
      left:leftTotal, covered: gapTotal ? (gapTotal - leftTotal)/gapTotal : 1}};
  }

  window.CashEngine = {plan:plan, SAMPLE:SAMPLE};
})();
