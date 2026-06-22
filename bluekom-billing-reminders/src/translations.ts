export type Language = 'en' | 'so';

export interface TranslationSet {
  welcome: string;
  signOut: string;
  yourNumber: string;
  officeName: string;
  instructionsTitle: string;
  instructionsStep1: string;
  instructionsStep2: string;
  instructionsStep3: string;
  backupData: string;
  resetMonth: string;
  resetConfirm: string;
  resetSuccess: string;
  simulatedTrackerDate: string;
  testDifferentDay: string;
  dayOfMonth: string;
  
  // Stats
  totalCustomers: string;
  dueToday: string;
  dueSoon: string;
  overdue: string;
  paidThisMonth: string;
  percentOfCustomers: string;
  noData: string;

  // Bulk / Queue reminder
  bulkSectionTitle: string;
  bulkSectionDesc: string;
  noRemindersToday: string;
  congratsAllSent: string;
  patientRemindCount: string;
  dueTodayHeader: string;
  dueSoonHeader: string;
  overdueHeader: string;
  currentQueue: string;
  whatsAppButton: string;
  smsButton: string;
  markAsPaidNext: string;
  skipGoNext: string;

  // File Manager
  filesHeader: string;
  blankFilePlaceholder: string;
  createBlankFileBtn: string;
  activeFileBadge: string;
  renameFileTitle: string;
  deleteConfirm: string;

  // Message template
  templateEditorTitle: string;
  templateEditorDesc: string;
  saveTemplateBtn: string;
  resetDefaultsBtn: string;
  templateLabel: string;
  placeholdersLabel: string;

  // Excel Importer
  importSectionTitle: string;
  importSectionDesc: string;
  dragDropText: string;
  selectExcelFile: string;
  importBtn: string;
  detectedMonthLabel: string;
  columnMappingTitle: string;
  columnMappingDesc: string;
  columnCustomerName: string;
  columnCustomerPhone: string;
  columnCustomerDueDay: string;
  columnCustomerAmount: string;
  columnCustomerStatus: string;
  successImportMessage: string;

  // Customer List
  customerBaseTitle: string;
  customerBaseDesc: string;
  searchPlaceholder: string;
  allStatusFilter: string;
  downloadExcelBtn: string;
  addCustomerBtn: string;
  modalAddCustomerTitle: string;
  modalEditCustomerTitle: string;
  customerNameLabel: string;
  customerPhoneLabel: string;
  customerDueDayLabel: string;
  customerAmountLabel: string;
  cancelBtn: string;
  saveBtn: string;
  actionsLabel: string;
  tableHeaderName: string;
  tableHeaderPhone: string;
  tableHeaderDueDay: string;
  tableHeaderAmount: string;
  tableHeaderStatus: string;
  tableHeaderActions: string;
  dangerZone: string;
  clearDatabaseBtn: string;
  clearDatabaseConfirm: string;
  clearDatabaseSuccess: string;
  undoPaidLabel: string;
}

export const translations: Record<Language, TranslationSet> = {
  en: {
    welcome: "Welcome",
    signOut: "Sign Out",
    yourNumber: "Your Number:",
    officeName: "Somaliland Office",
    instructionsTitle: "How to send billing reminder messages to customers (Somaliland Reminders System)",
    instructionsStep1: "1. Upload Excel: load your Excel file (Customer, Phone, and Due Day) in the section below.",
    instructionsStep2: "2. Customize Message: customize the text template editor according to your needs.",
    instructionsStep3: "3. Dispatch: Click 'Remind' to open the WhatsApp API message chat automatically. Click status to edit/mark as Paid.",
    backupData: "Backup Data",
    resetMonth: "Reset New Month",
    resetConfirm: "Are you sure you want to start a new billing month? This will clear the 'Paid' status of all customers and reset them to 'Unpaid' for the new cycle.",
    resetSuccess: "Billing month cycle reset successfully! 📅",
    simulatedTrackerDate: "Simulated Tracker Date:",
    testDifferentDay: "Test a different day of the month:",
    dayOfMonth: "th of the month",
    
    // Stats
    totalCustomers: "Total Customers",
    dueToday: "Due Today",
    dueSoon: "Due Soon",
    overdue: "Overdue",
    paidThisMonth: "Paid This Month",
    percentOfCustomers: "of customers",
    noData: "No data available",

    // Bulk / Queue reminder
    bulkSectionTitle: "⚡ Automated Dispatch Queue (Smart Bulk Reminders)",
    bulkSectionDesc: "Automatically aggregates who needs a reminder today based on simulated date comparison checks. Keep tapping 'Remind & Next' to quickly dispatch to everyone without manual list hunting.",
    noRemindersToday: "No pending reminders are scheduled with unpaid status for the simulated day! All caught up.",
    congratsAllSent: "🎉 Outstanding! All reminders for today's queue have been dispatched successfully.",
    patientRemindCount: "Reminded {} times this month",
    dueTodayHeader: "Due Today",
    dueSoonHeader: "Due Soon",
    overdueHeader: "Overdue",
    currentQueue: "Queue Profile",
    whatsAppButton: "Remind on WhatsApp",
    smsButton: "Remind on SMS",
    markAsPaidNext: "Mark as Paid & Next",
    skipGoNext: "Skip & Go Next",

    // File Manager
    filesHeader: "📂 Customer Lists & Excel Files (My Files & Sheets)",
    blankFilePlaceholder: "New sheet name... e.g. June Bills",
    createBlankFileBtn: "Create Blank Sheet",
    activeFileBadge: "Active Sheet",
    renameFileTitle: "Rename Sheet",
    deleteConfirm: "Are you sure you want to delete this sheet permanently? This action cannot be undone.",

    // Message template
    templateEditorTitle: "📝 Billing Reminder Message Template",
    templateEditorDesc: "Configure the personalized text automatically compiled for WhatsApp and SMS dispatching. Do not worry about formatting international numbers.",
    saveTemplateBtn: "Save Template",
    resetDefaultsBtn: "Reset to Somali Default",
    templateLabel: "Message Body Context",
    placeholdersLabel: "Dynamic variables available: {customerName} | {dueDay} | {amount} | {companyName}",

    // Excel Importer
    importSectionTitle: "📥 Import Somali Customer Database from Excel",
    importSectionDesc: "Highly robust parser detecting local phone numbers (Somaliland 063/065), due calendar dates or text values automatically. Keeps your billing cycle persistent.",
    dragDropText: "Drag & drop files here, or click to browse",
    selectExcelFile: "Only supports .xlsx or .xls Excel Spreadsheets",
    importBtn: "Import Sheet",
    detectedMonthLabel: "Detect Month Cycle:",
    columnMappingTitle: "Select Excel Mapping Columns",
    columnMappingDesc: "Our intelligent algorithm has detected matches automatically. Correct column titles below if needed:",
    columnCustomerName: "Customer Name Column",
    columnCustomerPhone: "Mobile Phone Column",
    columnCustomerDueDay: "Due Day / Date Column",
    columnCustomerAmount: "Monthly Price / Amount",
    columnCustomerStatus: "Paid / Unpaid Column",
    successImportMessage: "Imported {} customers successfully! 🚀",

    // Customer List
    customerBaseTitle: "👥 Customer Management Desk & Detailed Directory",
    customerBaseDesc: "View and filter your full imported active sheet. To configure status manually, click the Edit pencil or toggle statuses.",
    searchPlaceholder: "Search by customer name or phone number...",
    allStatusFilter: "All Customers",
    downloadExcelBtn: "Download Excel Spreadsheet",
    addCustomerBtn: "Add New Customer",
    modalAddCustomerTitle: "Add New customer to Billing",
    modalEditCustomerTitle: "Edit Customer Details",
    customerNameLabel: "Full Name",
    customerPhoneLabel: "Mobile Number (Somaliland Format, e.g. 63XXXXXXX)",
    customerDueDayLabel: "Monthly Due Day (1 - 31)",
    customerAmountLabel: "Monthly Amount ($ USD)",
    cancelBtn: "Cancel",
    saveBtn: "Save",
    actionsLabel: "Actions",
    tableHeaderName: "Customer Name",
    tableHeaderPhone: "Phone",
    tableHeaderDueDay: "Due Day",
    tableHeaderAmount: "Amount",
    tableHeaderStatus: "Status",
    tableHeaderActions: "Action",
    dangerZone: "Danger Zone",
    clearDatabaseBtn: "Clear Active Sheet Customers",
    clearDatabaseConfirm: "CRITICAL: Are you sure you want to delete all customers in this active sheet?",
    clearDatabaseSuccess: "Active sheet has been cleaned successfully.",
    undoPaidLabel: "Hada waa Paid",
  },
  so: {
    welcome: "Waa lagu soo dhaweeyay",
    signOut: "Ka bixi (Sign Out)",
    yourNumber: "Nambarkaaga:",
    officeName: "Somaliland Office",
    instructionsTitle: "Habka loo diro fariimaha xasuusinta macaamiisha (Somaliland Reminders System)",
    instructionsStep1: "1. Soo rar Excel: ku shub faylkaaga Excel (Macaamil, Taleefoon, iyo Maalin kasta) qeybta hoose.",
    instructionsStep2: "2. Hagaaji Fariinta: ku habayso qoraalka af-soomaaliga ah template editor.",
    instructionsStep3: "3. Sii daa: Guji 'Xasuusi' si uu nidaamku si toos ah fariinta WhatsApp kuugu furto. Markaad dhamayso biilka qofka guji statust-ka si uu u noqdo Paid.",
    backupData: "Backup Xogta",
    resetMonth: "Reset Bisha Cusub",
    resetConfirm: "Ma hubtaa inaad rabto inaad bilawdo bil cusub? Tani waxay dhammaan macaamiisha ka bixin doontaa heerka 'Paid' oo dib ayey ugu celin doontaa 'Unpaid' si loogu diro xasuusinta cusub.",
    resetSuccess: "Si guul leh ayaa loo dib-u-habeeyey biilasha bishan cusub! 📅",
    simulatedTrackerDate: "Tijaabinta Taariikhda:",
    testDifferentDay: "Tijaabi maalin ka duwan maanta:",
    dayOfMonth: "da bisha",
    
    // Stats
    totalCustomers: "Macaamiisha Guud",
    dueToday: "Maanta oo la Gaadhey",
    dueSoon: "Dhowaan la Gaadhayo",
    overdue: "Garash bixintii Dhaaftay",
    paidThisMonth: "Lacag-bixiyey",
    percentOfCustomers: "macaamiisha ah",
    noData: "Ma jiraan xog",

    // Bulk / Queue reminder
    bulkSectionTitle: "⚡ Safka Fariimaha Xasuusinta (Safka Bulk Reminders)",
    bulkSectionDesc: "Halkan waxaad ku arkaysaa macaamiisha maanta ku habboon in xasuusin loo diro. Guji badhanka si aad fariinta ugu furto WhatsApp, dabadeedna u gudub qofka xiga si aad u badbaadiso waqtigaaga.",
    noRemindersToday: "Ma jiraan macaamiil u baahan xasuusin maanta oo aan wali bixin biilkoodii! Shaqadu waa dhameystiran tahay.",
    congratsAllSent: "🎉 Hambalyo! Dhammaan macaamiishii u baahnaa xasuusin maanta waa loo diray si guul leh.",
    patientRemindCount: "Waxaa loo diray xasuusin {} jeer bishan",
    dueTodayHeader: "Maanta oo la Gaadhey",
    dueSoonHeader: "Dhowaan la Gaadhayo",
    overdueHeader: "Waqtigu Dhaafay",
    currentQueue: "Macaamilka Hadda",
    whatsAppButton: "U dir fariinta WhatsApp",
    smsButton: "U dir fariinta SMS",
    markAsPaidNext: "Macmiilku hadda wuu bixiyey (Mark as Paid & go next)",
    skipGoNext: "Ka Gudub (Skip & go next)",

    // File Manager
    filesHeader: "📂 Xogta iyo Faylasha Macaamiisha (My Files & Sheets)",
    blankFilePlaceholder: "Magaca faylka cusub... tusaale: Biilka Juun",
    createBlankFileBtn: "Abuur Fayl Cusub (Blank)",
    activeFileBadge: "Faylka Hadda Furgan",
    renameFileTitle: "Badal Magaca Faylka",
    deleteConfirm: "Ma hubtaa inaad rabto inaad tirtirto faylkan weligiis? Xogtan dib looma soo celin karo.",

    // Message template
    templateEditorTitle: "📝 Helitaanka Template-ka Fariimaha",
    templateEditorDesc: "Halkan ku beddel qoraalka farriinta xusuusinta ee si toos ah loo dirayo marka macaamiisha loola xidhiidho WhatsApp ama SMS.",
    saveTemplateBtn: "Kaydi Template-ka",
    resetDefaultsBtn: "Ku celi Somali Default",
    templateLabel: "Qoraalka Fariinta",
    placeholdersLabel: "Furayaasha la isku beddelayo: {customerName} | {dueDay} | {amount} | {companyName}",

    // Excel Importer
    importSectionTitle: "📥 Ka soo rar Macaamiisha Faylka Excel",
    importSectionDesc: "Xogtiye sahlan oo si toos ah u aqoonsanaya magaca, telefoonka (063/065), maalinta lacag-bixinta, iyo qiimaha.",
    dragDropText: "Ku soo tuur faylka halkan, ama guji si aad u doorato",
    selectExcelFile: "Kaliya wuxuu aqbalaa faylasha noocoodu yahay .xlsx ama .xls",
    importBtn: "Soo Rar Faylka",
    detectedMonthLabel: "Dooro Bisha Cycle-ka:",
    columnMappingTitle: "Dooro Tiirarka (Column Mappings)",
    columnMappingDesc: "Nidaamkeenu si toos ah ayuu u aqoonsaday magacyada tiirarka. Fadlan sax haddii loo baahdo:",
    columnCustomerName: "Tiirka Magaca Macmiilka",
    columnCustomerPhone: "Tiirka Telefoonka",
    columnCustomerDueDay: "Tiirka Maalinta Lacag Bixinta",
    columnCustomerAmount: "Tiirka Qiimaha Biilka",
    columnCustomerStatus: "Tiirka Xaalada Lacag Bixinta",
    successImportMessage: "Waxaa si guul leh loo soo galiyay {} macaamiil ah! 🚀",

    // Customer List
    customerBaseTitle: "👥 Maamulka iyo Liiska Macaamiisha oo Dhamaystiran",
    customerBaseDesc: "Shaxda hoose waxay ku tusaysaa xaaladda macmiil kasta. Waad baadhi kartaa, edit-garayn kartaa, ama tirtiri kartaa xogtiisa.",
    searchPlaceholder: "Ku baar magac ama nambar telefoon...",
    allStatusFilter: "Dhammaan Macaamiisha",
    downloadExcelBtn: "La soo deg Excel Saf ah",
    addCustomerBtn: "Ku Dar Macmiil Cusub",
    modalAddCustomerTitle: "Ku dar Macamiil Cusub",
    modalEditCustomerTitle: "Wax ka badal Macmiilka",
    customerNameLabel: "Magaca Buuxa",
    customerPhoneLabel: "Taleefanka (Somaliland Format, tusaale: 63XXXXXXX)",
    customerDueDayLabel: "Maalinta Lacag Bixinta (1 - 31)",
    customerAmountLabel: "Qiimaha Biilka ($ USD)",
    cancelBtn: "Ka laabo",
    saveBtn: "Kaydi",
    actionsLabel: "Waxa aad ku samayn karto",
    tableHeaderName: "Magaca Macmiilka",
    tableHeaderPhone: "Taleefanka",
    tableHeaderDueDay: "Maalinta Biilka",
    tableHeaderAmount: "Qiimaha Biilka",
    tableHeaderStatus: "Xaaladda",
    tableHeaderActions: "Waxa ku Haboon",
    dangerZone: "Qeybta Halista ah (Danger Zone)",
    clearDatabaseBtn: "Tirtir canbeeryada (Clear Database)",
    clearDatabaseConfirm: "CRITICAL DIGNIIN: Ma hubtaa inaad rabto inaad gebi ahaanba tirtirto dhammaan macaamiisha faylkan ku jira?",
    clearDatabaseSuccess: "Xogtii faylkan ku jirtay waa la tirtiray.",
    undoPaidLabel: "Hada waa Paid",
  }
};
