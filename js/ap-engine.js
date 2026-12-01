/* FinanceOps AI Assistant — deterministic AP rules engine (browser version).
   Same rules as financeops-assistant/scripts/analyze_ap.py. Runs entirely in the browser; no data is sent anywhere. */
(function(){
  var DAY = 86400000;
  function d(s){ if(!s) return null; var t = new Date(String(s).trim().slice(0,10)+'T00:00:00'); return isNaN(t) ? null : t; }
  function num(v){ if(typeof v==='number') return v; var s=String(v==null?'':v).replace(/[,\s]/g,''); var neg=/^\(.*\)$/.test(s); s=s.replace(/[()]/g,''); var n=parseFloat(s); return isNaN(n)?0:(neg?-n:n); }
  function r2(x){ return Math.round(x*100)/100; }
  function rawKey(s){ return String(s||'').trim().toUpperCase(); }
  function digitKey(s){ var m=String(s||'').replace(/\D/g,'').replace(/^0+/,''); return m; }

  var BUCKETS = ['Not yet due','1–30','31–60','61–90','91–180','180+'];
  function bucket(days){ if(days<=0) return 0; if(days<=30) return 1; if(days<=60) return 2; if(days<=90) return 3; if(days<=180) return 4; return 5; }

  function analyze(rows, asOfStr){
    var asOf = d(asOfStr) || new Date();
    var items = rows.map(function(r,i){
      var inv = d(r.invoice_date), due = d(r.due_date), dueAssumed = false;
      if(!due && inv){ due = new Date(inv.getTime()+30*DAY); dueAssumed = true; }
      return { i:i, supplier_id:String(r.supplier_id||'').trim(), supplier_name:String(r.supplier_name||r.supplier_id||'').trim(),
        entity:String(r.entity||'').trim(), invoice_no:String(r.invoice_no==null?'':r.invoice_no), invoice_date:inv, due_date:due,
        dueAssumed:dueAssumed, amount:num(r.amount), doc_type:String(r.doc_type||'Invoice'), description:String(r.description||'') };
    });

    // data quality
    var dq = [];
    items.forEach(function(x){
      if(!x.invoice_no.trim()) dq.push({row:x, issue:'Missing invoice number'});
      if(x.invoice_date && x.invoice_date > asOf) dq.push({row:x, issue:'Invoice dated after the report date'});
      if(!x.invoice_date) dq.push({row:x, issue:'Missing or unreadable invoice date'});
      if(x.amount < 0 && !/credit/i.test(x.doc_type)) dq.push({row:x, issue:'Negative amount on a document not marked as credit note'});
      if(x.dueAssumed) dq.push({row:x, issue:'No due date: 30 days assumed'});
      if(x.invoice_no !== x.invoice_no.trim()) dq.push({row:x, issue:'Invoice number has extra spaces'});
    });

    // duplicates
    var bySup = {};
    items.forEach(function(x){ if(x.amount>0 && x.invoice_no.trim()) (bySup[x.supplier_id]=bySup[x.supplier_id]||[]).push(x); });
    var dups = [], used = {};
    function addGroup(tier, list, reason){
      var ids = list.map(function(x){return x.i;});
      dups.push({tier:tier, reason:reason, items:list, exposure:r2(list[0].amount*(list.length-1))});
      ids.forEach(function(id){ used[id] = used[id] || tier; });
    }
    Object.keys(bySup).forEach(function(s){
      var L = bySup[s], g;
      g = {}; L.forEach(function(x){ var k=rawKey(x.invoice_no)+'|'+x.amount.toFixed(2); (g[k]=g[k]||[]).push(x); });
      Object.keys(g).forEach(function(k){ if(g[k].length>1) addGroup('Exact', g[k], 'Same supplier, invoice number and amount'); });
      g = {}; L.forEach(function(x){ var dk=digitKey(x.invoice_no); if(!dk) return; var k=dk+'|'+x.amount.toFixed(2); (g[k]=g[k]||[]).push(x); });
      Object.keys(g).forEach(function(k){ var grp=g[k]; if(grp.length<2) return;
        var raws={}; grp.forEach(function(x){raws[rawKey(x.invoice_no)]=1;});
        if(Object.keys(raws).length>1) addGroup('Likely', grp, 'Same supplier and amount; invoice number written differently'); });
      g = {}; L.forEach(function(x){ var k=x.amount.toFixed(2); (g[k]=g[k]||[]).push(x); });
      Object.keys(g).forEach(function(k){ var grp=g[k].filter(function(x){return !used[x.i] && x.invoice_date;}); if(grp.length<2) return;
        grp.sort(function(a,b){return a.invoice_date-b.invoice_date;});
        for(var j=1;j<grp.length;j++){ var a=grp[j-1], b=grp[j];
          if((b.invoice_date-a.invoice_date)/DAY<=14 && digitKey(a.invoice_no)!==digitKey(b.invoice_no)) addGroup('Possible',[a,b],'Same supplier and amount within 14 days; different invoice numbers'); }
      });
    });
    var tierOrder={Exact:0,Likely:1,Possible:2};
    dups.sort(function(a,b){return tierOrder[a.tier]-tierOrder[b.tier] || b.exposure-a.exposure;});

    // aging + suppliers + entities
    var aging = BUCKETS.map(function(n){return {name:n,amount:0,count:0};});
    var sup = {}, ent = {};
    items.forEach(function(x){
      var od = x.due_date ? Math.floor((asOf-x.due_date)/DAY) : 0;
      x.overdueDays = od;
      var b = bucket(od); aging[b].amount += x.amount; aging[b].count++;
      var s = sup[x.supplier_id] = sup[x.supplier_id] || {id:x.supplier_id,name:x.supplier_name,balance:0,invoices:0,overdue:0,oldest:0};
      s.balance += x.amount; if(x.amount>0) s.invoices++;
      if(od>0 && x.amount>0){ s.overdue += x.amount; s.oldest = Math.max(s.oldest, od); }
      var e = ent[x.entity||'—'] = ent[x.entity||'—'] || {name:x.entity||'—',balance:0,overdue:0};
      e.balance += x.amount; if(od>0 && x.amount>0) e.overdue += x.amount;
    });
    aging.forEach(function(a){a.amount=r2(a.amount);});
    var suppliers = Object.keys(sup).map(function(k){var s=sup[k]; s.balance=r2(s.balance); s.overdue=r2(s.overdue); return s;}).sort(function(a,b){return b.balance-a.balance;});
    var total = r2(items.reduce(function(t,x){return t+x.amount;},0));
    var gross = r2(items.reduce(function(t,x){return t+(x.amount>0?x.amount:0);},0));
    suppliers.forEach(function(s){ s.share = total ? s.balance/total : 0; });
    var overdue = r2(items.reduce(function(t,x){return t+(x.overdueDays>0 && x.amount>0 ? x.amount:0);},0));
    var over90 = r2(aging[4].amount + aging[5].amount);
    var top5 = suppliers.slice(0,5).reduce(function(t,s){return t+s.balance;},0);

    return {
      asOf: asOf, rows: items.length,
      kpi: { total: total, gross: gross, suppliers: suppliers.length,
        invoices: items.filter(function(x){return x.amount>0;}).length,
        overdue: overdue, overduePct: gross ? overdue/gross : 0, over90: over90,
        dupGroups: dups.length, dupExposure: r2(dups.reduce(function(t,g){return t+g.exposure;},0)),
        top5Share: total ? top5/total : 0 },
      aging: aging, suppliers: suppliers,
      debitBalances: suppliers.filter(function(s){return s.balance<0;}),
      entities: Object.keys(ent).map(function(k){var e=ent[k]; e.balance=r2(e.balance); e.overdue=r2(e.overdue); return e;}).sort(function(a,b){return b.balance-a.balance;}),
      duplicates: dups, dataQuality: dq
    };
  }

  function parseCSV(text){
    var rows=[], row=[], f='', q=false;
    text = text.replace(/^﻿/,'');
    for(var i=0;i<text.length;i++){ var c=text[i];
      if(q){ if(c==='"'){ if(text[i+1]==='"'){f+='"';i++;} else q=false; } else f+=c; }
      else if(c==='"') q=true; else if(c===','){row.push(f);f='';}
      else if(c==='\n'||c==='\r'){ if(c==='\r'&&text[i+1]==='\n') i++; row.push(f); rows.push(row); row=[]; f=''; }
      else f+=c; }
    if(f||row.length){row.push(f);rows.push(row);}
    rows = rows.filter(function(r){return r.some(function(x){return String(x).trim();});});
    var h = rows.shift().map(function(x){return x.trim().toLowerCase().replace(/[^a-z0-9]+/g,'_').replace(/^_|_$/g,'');});
    return rows.map(function(r){ var o={}; h.forEach(function(k,j){o[k]=r[j];}); return o; });
  }

  window.APEngine = { analyze: analyze, parseCSV: parseCSV, BUCKETS: BUCKETS };
})();
