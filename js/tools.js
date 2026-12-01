/* Case-study content. Facts only, anonymised: no hotel, company, bank or supplier names; no real amounts.
   Fields marked [ADD: …] are waiting for Mohamed. */
window.TOOLS = [
  {
    slug: "bank-reconciliation",
    ref: "T-01",
    title: "Bank reconciliation for multiple hotels, in one run",
    short: "Matches bank statements against the ledger for each hotel and carries open items to next month.",
    chips: ["Monthly", "Multi-hotel", "Two banks"],
    problem: "Every hotel's bank accounts have to be reconciled against the ledger each month. Statements arrive in different formats depending on the bank and the export, and open items such as deposits in transit and outstanding cheques must be carried correctly from one month to the next.",
    inputs: ["Bank statement exports (three formats)", "Ledger report from the ERP", "Last month's open items"],
    outputs: ["Matched and unmatched items", "Reconciliation difference", "Open items carried forward"],
    how: [
      "Choose the month's folder. The tool recognises each file on its own: bank statements by the account number in the header, ledger reports by the account code and business unit.",
      "Reads three statement layouts across two banks without manual reformatting.",
      "Matches bank lines to ledger lines and lists what is left on each side.",
      "Brings forward last month's open items and calculates the opening position automatically.",
      "Rolls the file forward to the next month, ready for the next run."
    ],
    controls: "The reconciliation must close to a difference of zero. If it doesn't, the difference is shown on its own, so the reviewer starts from the gap instead of from every line.",
    before: "Each statement format had to be read and matched against the ledger separately for every hotel and bank account.",
    after: "One file per hotel, one run per month, with the reviewer working only on unmatched items.",
    built: ["Excel VBA", "ERP ledger export", "AI-assisted development (Claude)"],
    lesson: "The hard part of reconciliation isn't matching. It's carrying open items correctly, month after month."
  },
  {
    slug: "input-vat-listing",
    ref: "T-02",
    title: "Monthly input-VAT listing, built from the ledger",
    short: "Prepares the purchases VAT listing in the tax portal's upload format, with supplier details and a review sheet.",
    chips: ["Monthly", "Tax", "Upload-ready"],
    problem: "Each month the purchases VAT has to be listed line by line, with the right supplier, tax registration number and address, in the exact format the tax portal accepts. The previous formula-based file needed manual edits and sometimes linked a VAT line to the wrong supplier.",
    inputs: ["VAT account lines from the ERP", "Supplier ledger lines", "Supplier master data"],
    outputs: ["Upload-ready VAT listing", "Review sheet", "List of missing supplier data"],
    how: [
      "Pulls the month's VAT lines and the related supplier ledger lines.",
      "Finds the supplier by matching both the reference and the journal, and follows the entry if it was transferred to another account.",
      "Fills registration number, official name and address from a supplier register that remembers every correction.",
      "Applies per-line overrides (invoice number, registration number, rate) kept in their own sheet.",
      "Builds the listing in the portal's format with one button."
    ],
    controls: "A review sheet shows every line with its source, and the old reference-only lookup's mismatches were identified and reported.",
    before: "A formula-based file with manual edits each month, missing supplier data and reference-only matching that could pick the wrong supplier.",
    after: "One button builds the listing; corrections are saved once and reused every month.",
    built: ["Excel VBA", "ERP data pull", "AI-assisted development (Claude)"],
    lesson: "Matching on one key is a guess. Matching on two keys is a control."
  },
  {
    slug: "vat-return",
    ref: "T-03",
    title: "One VAT return workbook for 16 hotels",
    short: "A multi-hotel version of the VAT listing with a simple step-by-step screen for staff.",
    chips: ["Monthly", "16 hotels", "Staff-friendly"],
    problem: "The same VAT return is needed for 16 hotels, prepared by different people. A tool that only its author can use doesn't scale.",
    inputs: ["Hotel and period selection", "ERP VAT and supplier data", "Shared supplier register"],
    outputs: ["VAT return file per hotel and month", "Missing-information list"],
    how: [
      "Start Here screen: choose hotel, year and month.",
      "Load data, then Prepare return: the workbook builds the listing for that hotel.",
      "Missing Info shows only what a person needs to fill in, highlighted in yellow.",
      "Export file saves the return with a standard name, ready to upload.",
      "Admin settings and calculation sheets stay hidden and protected."
    ],
    controls: "Rates are checked line by line (14%, with 5% detected when the tax-to-amount ratio shows it). Supplier data is shared across hotels, so one correction fixes every hotel.",
    before: "A separate file and a separate routine for each hotel.",
    after: "One workbook, one screen and four steps for all 16 hotels.",
    built: ["Excel VBA", "ERP data pull", "AI-assisted development (Claude)"],
    lesson: "Automation is finished when someone else can run it."
  },
  {
    slug: "withholding-tax",
    ref: "T-04",
    title: "Quarterly withholding tax, rate by rate, line by line",
    short: "Builds the quarterly withholding-tax return with the correct rate per line, supplier data and a review sheet.",
    chips: ["Quarterly", "16 hotels", "E-invoice lookup"],
    problem: "Withholding tax is deducted at different rates (1%, 3%, 5%), and one supplier can have different rates on different invoices. The previous file assumed a fixed rate, calculated the net amount with the wrong formula and skipped its first line.",
    inputs: ["Withholding account lines from the ERP", "Supplier ledger and journals", "National e-invoicing portal (optional)"],
    outputs: ["Quarterly return in the required layout", "Summary per supplier and rate", "Missing-information list"],
    how: [
      "Finds each line's rate in a fixed order: rate written in the description, then the line's own invoice in the ledger, then the original journal.",
      "Never infers a rate from the supplier's other invoices. Lines that stay unclear are flagged, not guessed.",
      "Looks up missing supplier registration numbers, names and addresses on the national e-invoicing portal, by invoice number, amount and date.",
      "Learns names typed in descriptions and links them to registration or ID numbers for next time.",
      "Exports the return in the exact quarterly layout used by the finance team."
    ],
    controls: "The return is compared to the ledger total with a visible Excel vs ERP difference. First live quarter for one hotel: 832 lines, difference zero.",
    before: "Fixed 1% rate, a wrong net-amount formula and a skipped first line in the old file. Supplier data was completed by hand.",
    after: "Rates resolved per line, supplier data partly filled from the e-invoicing portal, and the total tied to the ledger.",
    built: ["Excel VBA", "E-invoicing portal API", "AI-assisted development (Claude)"],
    lesson: "When a rule has exceptions, the tool should flag the exception, never guess it."
  },
  {
    slug: "esign-reconciliation",
    ref: "T-05",
    title: "Bank payments vs e-signature uploads",
    short: "Checks that every cheque and transfer paid from the bank was uploaded to the e-signature platform.",
    chips: ["On demand", "Dashboard", "One button"],
    problem: "Every supplier payment must also be uploaded to the e-signature platform. Finding the ones that weren't, across cheques and transfers, meant comparing two reports line by line.",
    inputs: ["Bank account report from the ERP", "E-signature payments report"],
    outputs: ["Dashboard: not uploaded, matched %", "Cheques and transfers to follow up", "Export for the accountant"],
    how: [
      "Run Reconciliation and pick the two reports. The tool works out which file is which.",
      "Cheques match by number, ignoring leading zeros. Transfers match by amount, one to one.",
      "Bank charges and lines dated before the first upload are excluded and counted.",
      "Shows a likely typo when an upload has the same amount but a cheque number that isn't in the bank.",
      "Export for accountant creates a clean follow-up list with a remarks column."
    ],
    controls: "Exclusions work only by cheque or reference, never by description, so nothing is removed by mistake. If no cheques match, the tool warns that the two reports may belong to different hotels.",
    before: "Two reports compared by hand to find payments missing from the e-signature platform.",
    after: "One button, a four-number dashboard and a follow-up list ready to send.",
    built: ["Excel VBA", "ERP report", "AI-assisted development (Claude)"],
    lesson: "The most useful output is the short list someone can act on today."
  },
  {
    slug: "payroll-bank-files",
    ref: "T-06",
    title: "Payroll bank files for every hotel, from one folder",
    short: "Converts each hotel's payroll sheet into the bank's salary-upload file, with the right debit account.",
    chips: ["Monthly", "14+ hotels", "Bank upload"],
    problem: "Each month, each hotel's payroll has to be converted into the bank's 20-column upload format. The debit account in the source sheets wasn't always the hotel's own account, and the bank rejects file names with dots or symbols.",
    inputs: ["Monthly payroll folder (one sub-folder per hotel)", "Approved list of hotel bank accounts", "Payment date and details"],
    outputs: ["One upload-ready bank file per hotel", "Results table"],
    how: [
      "Choose the month's folder. Each sub-folder name identifies the hotel.",
      "The debit account comes from the approved account list, not from the source sheet, which is treated only as a warning.",
      "A per-month override allows paying a hotel from a sister hotel's account when that is decided.",
      "Builds each file in the bank's format, with references like HOTEL + period + purpose + number.",
      "Saves files with bank-safe names and shows a results table."
    ],
    controls: "Checked against a full real month: every hotel's file matched the files previously prepared by hand, row by row, except date and reference.",
    before: "Each hotel's bank file prepared by hand, with the risk of drawing salaries from the wrong account.",
    after: "One click per month for all hotels, with account control built in.",
    built: ["Excel VBA", "Bank upload template", "AI-assisted development (Claude)"],
    lesson: "Source files can be wrong. The tool should trust the master list, not the input."
  },
  {
    slug: "monthly-consolidation",
    ref: "T-07",
    title: "Monthly hotel reports consolidated into three master files",
    short: "Merges every hotel's monthly tax, currency payments and currency sales reports into group master files.",
    chips: ["Monthly", "All hotels", "No Excel needed"],
    problem: "Each hotel sends a monthly folder with tax and government fees, foreign-currency payments and foreign-currency sales. These have to be copied into three group master files.",
    inputs: ["One folder per hotel", "Blank master templates"],
    outputs: ["Three completed master files", "Run log"],
    how: [
      "Run one file. The script reads every hotel folder.",
      "Rows are matched by hotel or company name, never by row number, so layout changes don't break it.",
      "Typed arithmetic values are taken; formulas that point to other cells are skipped.",
      "Sales blocks grow automatically, with totals rebuilt.",
      "Writes the masters into a dated output folder with a log of what was read."
    ],
    controls: "A run log lists every file and value taken. Known manual adjustments are kept as a manual review step until they are agreed as rules.",
    before: "Copying each hotel's figures into three master files by hand.",
    after: "One run produces all three masters, with a log to review.",
    built: ["PowerShell", "Excel file structure (no Excel required)", "AI-assisted development (Claude)"],
    lesson: "Match on names, not positions. Positions change; names don't."
  },
  {
    slug: "supplier-transfers",
    ref: "T-08",
    title: "Supplier transfer forms and e-signature requests in a batch",
    short: "Turns a list of supplier payments into printed bank transfer forms and e-signature requests.",
    chips: ["Ongoing", "Batch", "Print + upload"],
    problem: "Each supplier transfer needs a bank paper form, with the amount in words and account details in the right boxes, plus an e-signature request. Done one by one, it's slow and every field is re-typed.",
    inputs: ["Transfers sheet: hotel, currency, amount, reason, beneficiary", "Beneficiary and account master data"],
    outputs: ["Printed bank transfer forms", "E-signature payment requests"],
    how: [
      "One row per payment. Account, beneficiary and bank data are looked up automatically.",
      "Prints all forms in one job, positioned on the bank's form.",
      "Print position is calibrated to the office printer.",
      "Sends each unsent row to the e-signature platform and marks it as sent.",
      "Every batch is confirmed before printing or sending."
    ],
    controls: "Amounts, hotels and reasons are confirmed before anything is printed or sent. The tool prepares payments; it never executes them.",
    before: "Each form filled by hand and each request created one by one.",
    after: "One list, one print job and one upload step.",
    built: ["Excel VBA", "PDF form", "AI-assisted development (Claude)"],
    lesson: "Automate the paperwork, keep the approval human."
  },
  {
    slug: "transfer-plan",
    ref: "T-09",
    demo: "cash.html",
    title: "Cash coverage and transfer planning across hotels",
    short: "Suggests the fewest transfers that bring every short hotel account back above the safety floor, in a fixed priority order.",
    chips: ["Daily", "Multi-hotel", "Two banks"],
    problem: "Every day, available balances are compared with salaries, VAT and other duties for each hotel in two banks. When an account will fall below the safety floor, someone has to decide where the money comes from, in which currency, and type every transfer by hand.",
    inputs: ["Available balances from both banks", "Duties per hotel (salaries, VAT, other)", "Safety floor and exchange rates"],
    outputs: ["Suggested transfer plan with priority and route", "Gaps that cannot be covered", "Approved lines added to the print queue"],
    how: [
      "Finds every hotel account whose free balance after duties is below the floor.",
      "Covers each gap in a fixed order: the hotel's own foreign currency, then its account at the other bank, then a hotel in the same company, and only then another company.",
      "Looks for one source that covers the whole gap to keep the number of transfers low, and never takes a source below the floor.",
      "Rounds amounts the way the treasury sheet does: 50,000 in local currency, 5,000 in foreign currency.",
      "One button adds the approved lines to the existing transfer list, where they are printed as usual."
    ],
    controls: "Nothing is sent to a bank. Every line needs a Yes before it is queued, transfers between companies are flagged as needing an invoice, and transfers between banks stay manual. Tested on real balances and on test copies with artificial shortages.",
    before: "Transfers were worked out and typed by hand from the balance sheet each day.",
    after: "One button suggests the plan; I review, approve and print.",
    built: ["Excel VBA", "Existing treasury workbook", "AI-assisted development (Claude)"],
    lesson: "Write the priority rules down first. Once they are explicit, a tool can follow them every day."
  }
];
