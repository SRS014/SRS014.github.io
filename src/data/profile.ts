// All site content lives here. Edit this file to update the portfolio; pages read from it.
// Facts come from the owner's brief (2026-10-04) and resume. Never add a phone number or home address.

export const site = {
  url: "https://srs014.github.io",
  name: "Sohan",
  fullName: "Sohanur Rahman Sohan",
  designation: "Power Platform Developer & Solution Builder",
  tagline: "Think deeper. Build smarter.",
  positioning:
    "Sohan is a Power Platform Developer and Solution Builder who designs and builds connected enterprise solutions across business applications, automation, data, and AI.",
  // First-person line shown in the home page hero. `positioning` above stays third person for search results and structured data.
  intro:
    "I build on the Microsoft Power Platform: Power Apps, code apps, automation and Copilot agents, connected to Dynamics 365, Dataverse, SharePoint and the wider Microsoft stack.",
  location: "Dhaka, Bangladesh",
  email: "srsohan014@gmail.com",
  links: {
    linkedin: "https://www.linkedin.com/in/srsohan014/",
    linkedinDisplay: "linkedin.com/in/srsohan014",
    github: "https://github.com/SRS014",
    githubDisplay: "github.com/SRS014",
    blog: "https://thefusionplatform.wordpress.com/",
    blogDisplay: "thefusionplatform.wordpress.com",
  },
  languages: ["Bengali (native)", "English (professional)"],
};

// The community Sohan runs. Only real facts; a channel with an empty url is not shown.
export const communityHub = {
  name: "Microsoft Power Platform Community Bangladesh",
  role: "Organiser and host",
  members: "120+",
  summary: "A LinkedIn community for people in Bangladesh who build on the Microsoft Power Platform. I share and reshare useful posts there and host a 30-minute live session every Sunday for developers, consultants, architects and anyone learning the platform, sometimes with a guest speaker.",
  activities: [
    "Regular posts and reshares of Power Platform news and how-tos on LinkedIn",
    "Weekly Power Platform & AI Community Session: every Sunday, 10:30 to 11:00 PM Bangladesh time, on Google Meet",
    "Topics: the latest Power Platform updates, AI adoption and use cases, code apps, Git and GitHub, Copilot and agents, then Q&A",
    "Questions and help between members on Facebook and WhatsApp",
  ],
  channels: [
    { label: "Join on LinkedIn", url: "https://www.linkedin.com/groups/14245943/" },
    { label: "Facebook page", url: "https://lnkd.in/eJAVSRDf" },
    { label: "Join Sunday's session (Google Meet)", url: "https://lnkd.in/eKcY_VSn" },
  ],
  // WhatsApp invite links attract spam when public, so people join through LinkedIn or Facebook instead.
  joinNote: "The WhatsApp group is for members: join on LinkedIn or Facebook first.",
};

export const resumeSummary =
  "Power Platform Developer and Solution Builder with 4+ years of designing and building connected enterprise solutions across business applications, automation, data and AI. Specialises in Power Apps, Power Automate, Power BI, Dataverse and Dynamics 365 Finance and Operations, with a focus on integrating D365 F&O with the Power Platform. Delivered a dozen or so custom apps and workflows, led a Power Apps team, mentored junior developers and worked closely with business stakeholders. Current focus: Copilot Studio and AI agents.";

export const about = {
  intro: [
    "I'm Sohan, a Power Platform professional in Dhaka with 4+ years of building low-code solutions that take manual work off people's plates, keep operations running smoothly and turn data into decisions.",
    "Most of my work sits where systems meet. I build with Power Apps, Power Automate, Power BI and Dataverse, and I integrate Dynamics 365 Finance and Operations with the Power Platform so data moves securely and reliably between them. I build Power BI dashboards on Dataverse, SQL Server and other sources, and I use Python and SQL to shape data for analysis.",
    "So far I've delivered a dozen or so custom apps and workflows, led a Power Apps team, mentored junior developers and worked side by side with business stakeholders. Right now I'm spending most of my learning time on Copilot Studio and AI agents.",
  ],
  goal: "I'm working toward becoming a Solution Architect: designing whole solutions, not only building the parts.",
  build: [
    { title: "Business apps", text: "Canvas and model-driven Power Apps for requests, approvals and day-to-day operations." },
    { title: "Automation", text: "Power Automate flows for approvals, notifications and data sync between systems." },
    { title: "Integration", text: "Power Platform connected to Dynamics 365 Finance and Operations and Dataverse." },
    { title: "Data and AI", text: "Power BI on clean data models, plus Copilot Studio agents." },
  ],
  skills: [
    "Power Apps (Canvas and Model-Driven)", "Power Automate", "Power BI", "Dataverse",
    "Dynamics 365 Finance and Operations", "Microsoft Fabric", "Copilot Studio", "Microsoft Copilot",
    "SharePoint", "SQL Server", "Python", "DAX", "Power Query", "Data modeling", "Business process automation",
  ],
};

export const experience = [
  {
    org: "Data Crafters",
    place: "Dhaka, Bangladesh",
    period: "May 2022 – present",
    roles: [
      {
        title: "Power Platform Developer, Power Apps and D365 F&O Integration Specialist",
        period: "January 2025 – present",
        points: [
          "Lead the Power Apps team; our low-code apps cut manual workload by 40%.",
          "Build Power Automate workflows for approvals, notifications and data sync.",
          "Integrate the Power Platform with D365 F&O and Dataverse for real-time data flow and reporting.",
          "Work with cross-functional stakeholders to shape requirements and deliver projects.",
          "Mentor junior developers and introduce practices for app design, testing and deployment.",
        ],
      },
      {
        title: "Associate Power Platform Developer, Power Apps and Automation Analyst",
        period: "May 2023 – December 2024",
        points: [
          "Built scalable Power Apps for request tracking and operational workflows.",
          "Automated data flows and approval chains with Power Automate cloud flows.",
          "Integrated D365 F&O with the Power Platform for secure, consistent data exchange.",
          "Designed and tuned Dataverse tables and relationships.",
          "Supported Power BI reporting with clean data models and real-time integration.",
        ],
      },
      {
        title: "Junior Data Analyst, Power BI and Data Modeling",
        period: "November 2022 – June 2023",
        points: [
          "Built Power BI dashboards on SQL Server, Dataverse and Excel sources.",
          "Cleaned and shaped data with Power Query and DAX.",
          "Built Power Apps data sources from SharePoint and Dataverse for embedded reporting.",
          "Automated approvals and alerts with Power Automate.",
        ],
      },
      {
        title: "Data Analyst Intern, Excel and Power BI Trainee",
        period: "May 2022 – October 2022",
        points: [
          "Prepared datasets and built Power BI dashboards for sales and operations trends while learning Power Query, DAX and visualisation principles.",
        ],
      },
    ],
  },
  {
    org: "Pythonista Planet",
    place: "",
    period: "January 2022 – October 2022",
    roles: [
      {
        title: "Python Programming Instructor",
        period: "January 2022 – October 2022",
        points: ["Taught core Python, data structures and object-oriented programming."],
      },
    ],
  },
  {
    org: "The Sparks Foundation",
    place: "Remote",
    period: "March 2022",
    roles: [
      {
        title: "Data Science and Business Analytics Intern",
        period: "March 2022",
        points: ["Completed projects in data science, machine learning and analytics with Python."],
      },
    ],
  },
];

export const education = [
  { degree: "B.Sc. in Computer Science and Engineering", school: "Varendra University", period: "2017 – 2021", note: "CGPA 3.78 / 4.00" },
];

export const honors = [
  "Competitor, programming competition at TechFest 2019",
  "Best Speaker, debate competition",
  "Guest speaker",
];

// Sources: the owner's Microsoft Learn transcript and Credly badges (both shared 2026-10-04).
// Every credential links to a public page where anyone can verify it.
// level picks the official badge (public/images/badges/). Expired ones go in `previous`, never in `active`.
export type CertLevel = "Expert" | "Associate" | "Fundamentals";
export const certLevels: CertLevel[] = ["Expert", "Associate", "Fundamentals"];
const learn = (id: string) =>
  `https://learn.microsoft.com/api/credentials/share/en-us/SohanurRahmanSohan-6350/${id}?sharingId=6050A3080F881232`;
const credly = (id: string) => `https://www.credly.com/badges/${id}`;
export type Verifier = "Microsoft Learn" | "Credly";
export type Cert = { name: string; exam: string; level: CertLevel; earned: string; expires: string | null; url: string; verifier: Verifier };
export type ExpiredCert = { name: string; exam: string; level: CertLevel; earned: string; expired: string; url: string; verifier: Verifier };
export const certifications = {
  // Newest first within each level. expires: null = doesn't expire (Fundamentals).
  active: [
    { name: "Microsoft Certified: Agentic AI Business Solutions Architect Expert", exam: "AB-100", level: "Expert", earned: "12 May 2026", expires: "13 May 2027", verifier: "Microsoft Learn", url: learn("455EA028B11CE5E4") },
    { name: "Microsoft Certified: Power Platform Solution Architect Expert", exam: "PL-600", level: "Expert", earned: "31 August 2025", expires: "1 September 2027", verifier: "Microsoft Learn", url: learn("47C4CF67EF642C5") },
    { name: "Microsoft Certified: Power Automate RPA Developer Associate", exam: "PL-500", level: "Associate", earned: "2 February 2026", expires: "3 February 2027", verifier: "Microsoft Learn", url: learn("FFB2F518734A4975") },
    { name: "Microsoft Certified: Fabric Data Engineer Associate", exam: "DP-700", level: "Associate", earned: "3 May 2025", expires: "4 May 2027", verifier: "Microsoft Learn", url: learn("A26553B519AAF705") },
    { name: "Microsoft Certified: Fabric Analytics Engineer Associate", exam: "DP-600", level: "Associate", earned: "11 June 2024", expires: "12 June 2027", verifier: "Microsoft Learn", url: learn("187DFCF0B263DBE7") },
    { name: "Microsoft Certified: Power Platform Developer Associate", exam: "PL-400", level: "Associate", earned: "26 September 2023", expires: "27 September 2027", verifier: "Microsoft Learn", url: learn("183FB37E489E1790") },
    { name: "Microsoft Certified: Power BI Data Analyst Associate", exam: "PL-300", level: "Associate", earned: "16 August 2022", expires: "17 August 2027", verifier: "Microsoft Learn", url: learn("3EFA1375FA52416") },
    { name: "Microsoft 365 Certified: Copilot and Agent Administration Fundamentals", exam: "AB-900", level: "Fundamentals", earned: "30 January 2026", expires: null, verifier: "Microsoft Learn", url: learn("6CD5EC1884E11FA0") },
    { name: "Microsoft Certified: Dynamics 365 Fundamentals (ERP)", exam: "MB-920", level: "Fundamentals", earned: "15 September 2025", expires: null, verifier: "Microsoft Learn", url: learn("3AC4E4A94B9BDF03") },
    { name: "Microsoft Certified: Power Platform Fundamentals", exam: "PL-900", level: "Fundamentals", earned: "31 December 2022", expires: null, verifier: "Credly", url: credly("38a28af1-e41f-4722-a7ca-ce9b2bd277f7") },
    { name: "Microsoft Certified: Azure Fundamentals", exam: "AZ-900", level: "Fundamentals", earned: "19 September 2022", expires: null, verifier: "Credly", url: credly("73021378-c65f-4cf7-899e-0286a05215c0") },
  ] as Cert[],
  // Expired certifications: shown with the Exam badge and an "Expired" label, never as current.
  previous: [
    { name: "Microsoft Certified: Power Platform App Maker Associate", exam: "PL-100", level: "Associate", earned: "13 February 2023", expired: "13 February 2024", verifier: "Credly", url: credly("b57ba1e8-7a85-428f-b9f8-7e98b7d2c5a0") },
  ] as ExpiredCert[],
  appliedSkills: [
    { name: "Create and manage automated processes by using Power Automate", earned: "3 November 2024", verifier: "Microsoft Learn", url: learn("1230A3686CBA4398") },
    { name: "Create and manage canvas apps with Power Apps", earned: "25 November 2023", verifier: "Microsoft Learn", url: learn("49ADA1F6A1460A67") },
  ],
  training: [
    { provider: "SQLBI", courses: ["DAX Patterns", "Data Modeling for Power BI", "Introduction to Data Modeling for Power BI", "Power BI Dashboard Design"] },
    { provider: "Coursera", courses: ["Python Data Structures", "Programming for Everybody"] },
  ],
};

// Real projects only, supplied or approved by the owner. Never add invented case studies.
// Each project gets a card on /projects/ and a detail page at /projects/<slug>/.
export type Project = {
  slug: string;
  title: string;
  value: string;
  area: string;
  problem: string;
  solution: string[];
  result: string[];
  // Issues found in testing. Text in `backticks` renders as code.
  findings?: { title: string; happened: string; fix: string }[];
  findingsIntro?: string;
  blog?: { title: string; url: string };
  // Demo video with burned-in captions; `captions` is a WebVTT track for screen readers and search
  video?: { src: string; poster: string; captions: string; title: string; note?: string };
  role: string;
  tags: string[];
  repo: string;
  diagram: { src: string; alt: string };
  screenshots: { src: string; alt: string; caption: string }[];
  shotsNote?: string;
  diagramNote?: string;
  related?: string;
};
const shot = (name: string) => `/projects/canvas-vs-pcf/shots/${name}.webp`;
const pshot = (name: string) => `/projects/procurement-approvals/shots/${name}.webp`;
const PROCUREMENT_SHOTS = [
  { src: pshot("01-home"), alt: "Home screen for a requester: four KPI cards, his purchase orders with status badges, and recent activity across all orders.", caption: "Home: KPIs, the requester's own orders, and what just happened." },
  { src: pshot("02-new-po"), alt: "New purchase order form for SAR 61,800 with Najd Digital Systems, and an approval route panel listing three approvers in order.", caption: "As the amount goes in, the route shows who will approve it." },
  { src: pshot("03-finance"), alt: "Purchase order detail as the Finance Director: the approval chain, the high-risk vendor warning and a budget check line above Approve and Reject buttons.", caption: "The finance step comes with a budget check written by a flow." },
  { src: pshot("04-chain"), alt: "Purchase order detail showing two approved steps and the Procurement Head step pending, with vendor details and the decision panel.", caption: "The chain shows who approved, when (Riyadh time) and what they said." },
  { src: pshot("05-list"), alt: "Purchase order list with search, status, department, vendor and date filters, and colour-coded status badges.", caption: "Every order, filterable by queue, status, department, vendor and date." },
  { src: pshot("06-vendors"), alt: "Vendor management screen with risk and status badges, and a high-risk security vendor's details and purchase history.", caption: "Vendors carry CR, VAT, risk and status; only approved vendors can be ordered from." },
];
const inspectionRepo = "https://github.com/SRS014/canvas-vs-pcf-inspection";
const inspectionDiagram = {
  src: "/projects/canvas-vs-pcf/architecture.svg",
  alt: "Architecture: inspectors use App 1 (Canvas only) and App 2 (Canvas with two React code components). Both apps read and write seven Dataverse tables. Source and deployment scripts live in GitHub.",
};
export const projects: Project[] = [
  {
    slug: "procurement-approvals",
    title: "Procurement Approvals on Power Platform",
    value: "Vendor and purchase-order approvals that route themselves: one canvas app, six Dataverse tables and four Power Automate flows, tested end to end with Playwright.",
    area: "Power Apps Canvas + Dataverse + Power Automate",
    problem:
      "A Saudi company approves purchase orders by forwarding emails: manager, then finance, then procurement. Nobody can see where an order is stuck, vendor details sit in a spreadsheet, and there's no record of who approved what.",
    solution: [
      "Six Dataverse tables: vendors with CR number, VAT number, risk and status; purchase orders with an autonumber PO-YYYYMM-########; one approval row per step; and an audit trail.",
      "A five-screen canvas app: dashboard, new PO with a live route preview, PO list with filters, PO detail with the approval chain and the decision panel, and vendor management. It works down to phone width.",
      "Four Power Automate flows do the routing. Under SAR 50,000 the manager decides. At or above it, finance and procurement follow. The threshold is an environment variable.",
      "The finance step gets a budget check written by a flow: the department's approved spend this year against its budget. Approvers get an email that opens the PO in the app.",
      "When the last approval lands, a flow emails the requester the chain and books a processing slot on the next Saudi working day (Sunday to Thursday).",
      "Everything is scripted: the schema, the sample data and the flows through the Dataverse Web API, and the canvas app as YAML generated from one Python file.",
    ],
    result: [
      "19 automated Playwright tests pass against the published app. They act as every persona and check each flow's result in Dataverse, not just the screen.",
      "Measured across five full test runs: after each approval, the next step opened in 4 to 7 seconds. The approval-request email took 7 to 24 seconds to send and log.",
      "Testing found five issues that a compile and the App Checker didn't. All five are fixed; see What testing found below.",
    ],
    findingsIntro: "Found by the Playwright suite against the published app on 31 October 2026. Every formula compiled cleanly, and App Checker reported nothing.",
    findings: [
      {
        title: "The whole app rendered at half size",
        happened: "The app began as a phone-format canvas. With the App layout set to Responsive, phone canvases count two design units per screen pixel, so `App.Width` was 2000 in a 1000 px window. Everything drew at half size, and a 390 px phone missed the phone layout.",
        fix: "The generator writes every size in screen pixels and multiplies it by `SCALE = 2`; the phone breakpoint became `App.Width < 700 * SCALE`.",
      },
      {
        title: "The first screen read the user before it was set",
        happened: "New apps run `OnStart` without blocking the first screen, so for a moment Home read an empty `gblMe`. The requester's list title came up blank, or even as \"Waiting for your decision\".",
        fix: "Screens read a named formula, `Me = Coalesce(gblMe, DefaultMe)`, which is calculated on demand and never empty.",
      },
      {
        title: "The vendor picker showed empty rows",
        happened: "The classic combo box listed 15 blank options for 7 vendors, so a requester couldn't choose a vendor. Its data was fine: a debug label showed all seven names.",
        fix: "A classic drop-down fed by a named formula that names its columns: `ForAll(ApprovedVendors, Name)`.",
      },
      {
        title: "The PO amount was blank on its own page",
        happened: "The detail screen kept the purchase order in a variable, `gblPO`. In Play mode that record came back without its `'Amount (SAR)'` column, so the header showed \"SAR\" and nothing else. The name, dates and requester all showed fine.",
        fix: "Read the amount with an explicit `LookUp(..., 'Amount (SAR)')` when the screen refreshes. A test now checks the header shows the right amount.",
      },
      {
        title: "Clicking a row did nothing",
        happened: "Gallery rows built from YAML didn't pass clicks up to the gallery, so selecting a purchase order in a list didn't open it.",
        fix: "A transparent full-row button with `Select(Parent)`, which also gives each row a keyboard stop and a spoken label.",
      },
    ],
    video: {
      src: "/projects/procurement-approvals/procurement-approvals-demo.mp4",
      poster: "/projects/procurement-approvals/procurement-approvals-demo-poster.jpg",
      captions: "/projects/procurement-approvals/procurement-approvals-demo.vtt",
      title: "A purchase order from request to approval, recorded by Playwright in the published app. Two long waits are shortened, and each cut shows how many seconds it skipped.",
      note: "Narration generated with a clone of my own voice.",
    },
    role: "Sole builder: data model, provisioning scripts, canvas app, flows, Playwright tests and demo video.",
    tags: ["Power Apps (Canvas)", "Power Fx", "Dataverse", "Power Automate", "Playwright", "Node.js", "Python"],
    repo: "https://github.com/SRS014/procurement-approvals-power-platform",
    diagram: {
      src: "/projects/procurement-approvals/architecture.svg",
      alt: "Architecture: a requester and three approvers use one canvas app that reads and writes six Dataverse tables. Flow 1 runs on Submit; Flows 2 to 4 are triggered by Dataverse rows and send email and calendar events through Outlook. A Playwright suite tests the published app.",
    },
    screenshots: PROCUREMENT_SHOTS,
    shotsNote: "From the Playwright runs against the published app. All people, vendors and purchase orders are fictional sample data.",
    diagramNote: "One canvas app, six tables, four flows.",
  },
  {
    slug: "canvas-equipment-inspections",
    title: "Equipment Inspections in Canvas",
    value: "A multi-stage inspection app in Power Apps Canvas and Dataverse, built to find exactly where Canvas stops.",
    area: "Power Apps Canvas + Dataverse",
    problem:
      "Inspectors check forklifts and conveyors across three warehouse sites. They need a checklist that changes with each answer, a live risk score with critical stops, photos of defects, and Dataverse as the record. The checklist and its rules live in tables, so a new template shouldn't need a new app.",
    solution: [
      "Seven Dataverse tables, with the checklist stored as a self-referencing question tree and the conditions held as data.",
      "Five Canvas screens: inspection list, guided start, staged checklist, photos with Pen markup, and review and submit.",
      "A live score in Power Fx: weights, an equipment-criticality multiplier, a cap at 100 and critical stops.",
      "Visibility is one named formula per level of the tree, because Power Fx functions can't call themselves.",
      "Every limit documented with evidence from the build, then confirmed in three test runs traced with Live monitor.",
    ],
    result: [
      "Signed off after three traced test runs.",
      "Ten documented limits. The biggest: Power Fx functions can't recurse, so the checklist stops at five levels and a sixth-level critical question never shows.",
      "23 automated Playwright tests pass against the published app. They check what it saved in Dataverse, not just the screen, and one confirms that the sixth level never shows.",
      "Those limits became the brief for the PCF version.",
    ],
    findingsIntro: "Found on 1 November 2026 while checking screenshots of the published app. The source compiled cleanly each time, so tests now cover the first three.",
    findings: [
      {
        title: "The word \"Text\" on the review screen",
        happened: "An earlier compile kept blank modern Text controls under the source's names and moved the real labels to `txtRevAnswersTitle_1` and `txtRevScoreKicker_1`. Both cards showed the control's default word above their headings.",
        fix: "Compiling the corrected source left one control per label. A test now checks that no control on any screen shows `Text`.",
      },
      {
        title: "Long questions were cut off",
        happened: "Contributing-question rows were 27 high in the published app while the source said 44, so a longer question lost its second line.",
        fix: "Taller rows, so the longest question and its tag fit. A test checks that the text stays inside its box.",
      },
      {
        title: "A new inspection hid above the list",
        happened: "After a submit, the list kept its scroll position while the new row arrived, so the row sat just above the visible area.",
        fix: "`Reset(galHomeInspections)` in the home screen's `OnVisible`, which scrolls the gallery back to the first item.",
      },
      {
        title: "A compile overwrote settings made in Studio",
        happened: "Compiling the source removed values set only in Studio, such as `AutoHeight` on seven labels, and the confirmation banner's label wrapped and clipped.",
        fix: "Those values are now in the source. I compare the live app with the source in both directions before compiling, and again after publishing.",
      },
    ],
    video: {
      src: "/projects/canvas-vs-pcf/equipment-inspections-demo.mp4",
      poster: "/projects/canvas-vs-pcf/equipment-inspections-demo-poster.jpg",
      captions: "/projects/canvas-vs-pcf/equipment-inspections-demo.vtt",
      title: "One forklift inspection from start to submit, recorded by Playwright in the published app. Two waits are shortened, and each cut shows how many seconds it skipped.",
      note: "Narration generated with a clone of my own voice.",
    },
    role: "Sole builder: data model, provisioning scripts, Canvas app, Playwright tests, demo video and write-up.",
    tags: ["Power Apps (Canvas)", "Power Fx", "Dataverse", "Playwright", "Live monitor", "Git"],
    repo: inspectionRepo,
    diagram: inspectionDiagram,
    screenshots: [
      { src: shot("app1-01-home"), alt: "App 1 home screen: inspection counts, average risk score and a list of inspections with status and risk.", caption: "Home: every inspection with its status, risk band and which app built it." },
      { src: shot("app1-10-new-inspection"), alt: "New inspection screen with a site, a forklift and its criticality selected.", caption: "Guided start: pick a site, then the equipment. Criticality sets the score multiplier." },
      { src: shot("app1-11-checklist-branch"), alt: "Checklist with a branch open to level five and a live risk panel showing 52.5 out of 100, High.", caption: "The checklist grows with each answer, then stops at level five. The sixth-level question never shows." },
      { src: shot("app1-12-critical-stop"), alt: "Checklist with the operator licence question answered No and the live risk panel showing 30 out of 100, Critical, critical stop.", caption: "One critical answer forces the Critical band, whatever the score." },
      { src: shot("app1-13-review"), alt: "Review screen listing answers by stage, the contributing questions and how the score was worked out.", caption: "Review shows every answer and how the score was worked out." },
      { src: shot("app1-14-pen-markup"), alt: "Photo screen in annotate mode with a freehand red circle drawn around a spanner's jaw using the Pen input.", caption: "Canvas markup is the Pen input: freehand strokes only." },
      { src: shot("app1-15-pen-saved"), alt: "Saved photo with the freehand circle and a note that strokes are stored as a separate image.", caption: "The strokes save as a separate image, apart from the photo." },
      { src: shot("app1-05-submitted"), alt: "Home screen with a banner confirming the inspection was submitted with risk 45.0, Critical, and the counts updated.", caption: "Submitted to Dataverse. The new inspection is the first row, and the counts update." },
    ],
    shotsNote: "From the Playwright runs against the published app. All sites, equipment and inspections are fictional sample data.",
    blog: { title: "When to Use Code Components in Canvas Apps", url: "https://thefusionplatform.wordpress.com/2026/10/19/when-to-use-code-components-in-canvas-apps/" },
    related: "canvas-pcf-rules-driven-inspections",
  },
  {
    slug: "canvas-pcf-rules-driven-inspections",
    title: "Canvas + PCF: Rules-Driven Inspections",
    value: "The same inspection app, with React + TypeScript code components where Canvas ran out.",
    area: "Power Apps Canvas + PCF code components",
    problem:
      "The Canvas version hit hard limits: a five-level checklist, a hard-coded cross-question rule, no compound risk rules, and freehand-only photo markup saved apart from the photo.",
    solution: [
      "InspectionChecklist: a React + TypeScript code component that walks the question tree recursively, evaluates rule trees stored as JSON and explains every point in the score.",
      "Compound risk rules held as Dataverse rows, so a new rule is a new row, not a new app version.",
      "PhotoAnnotator: numbered markers, arrows, boxes, freehand and notes, saved as a flattened JPEG plus editable mark data.",
      "Canvas still owns every Dataverse read and write. Code components in canvas apps have no Dataverse Web API, so data goes in as JSON (`QuestionsJson`, `RulesJson`, `AnswersJson`) and results come back through output properties (`AnswersOut`, `Score`, `Band`, `ExplanationJson`), which Canvas reads in `OnChange`.",
    ],
    result: [
      "No depth limit: the sixth-level critical question shows and scores.",
      "23 automated Playwright tests pass against the published app, and they check what it saved in Dataverse. 15 unit tests cover the scoring engine and the Canvas data contract.",
      "Testing in the real canvas app found five issues, all fixed, and one that's still open. See What testing found below.",
    ],
    findingsIntro: "The first three came from testing the published canvas app on 18 October 2026, and the local test harness showed none of them. The rest came from the Playwright runs on 2 November 2026.",
    findings: [
      {
        title: "The screen didn't redraw after a click",
        happened: "In the canvas app, `updateView` didn't run after `notifyOutputChanged` when no input had changed, so a click saved the answer but the screen stayed the same. The local test harness did redraw, which hid it.",
        fix: "The React view re-renders itself through a small store.",
      },
      {
        title: "The wrong width inside auto-layout",
        happened: "Inside an auto-layout container, `allocatedWidth` matched the control's Width property, not its laid-out width, so the question column collapsed.",
        fix: "Both views fill 100% of the control's box.",
      },
      {
        title: "Columns Power Apps never fetched",
        happened: "The questions reached the component only through `JSON(DropColumns(colQ, Rec))`. A Live monitor trace showed the question query fetching 9 columns; the parent, condition, weight and option columns were never requested. Every question showed and the risk score stayed at 0.",
        fix: "Name every column: `JSON(ShowColumns(colQ, ...))`.",
      },
      {
        title: "Long questions were cut off",
        happened: "Rows under Contributing questions were 44 high, so the longest question and its CRITICAL STOP tag lost their third line.",
        fix: "Taller rows, and a test that checks the text stays inside its box. The test failed before the fix and passes after it.",
      },
      {
        title: "A new inspection hid above the list",
        happened: "After a submit, the list kept its scroll position while the new row arrived, so the row sat just above the visible area.",
        fix: "`Reset(galHomeInspections)` in the home screen's `OnVisible`. A test now checks that the new inspection is the first row in view.",
      },
      {
        title: "A closed freehand circle disappears (still open)",
        happened: "The annotator keeps a freehand stroke only if its first and last points are apart, so a circle that ends where it started is discarded. Open curves save normally.",
        fix: "Not fixed yet. Measuring the stroke's length would solve it, and that needs a new component version.",
      },
    ],
    video: {
      src: "/projects/canvas-vs-pcf/rules-driven-inspections-demo.mp4",
      poster: "/projects/canvas-vs-pcf/rules-driven-inspections-demo-poster.jpg",
      captions: "/projects/canvas-vs-pcf/rules-driven-inspections-demo.vtt",
      title: "The same inspection through the code components, recorded by Playwright in the published app. Three waits are shortened, and each cut shows how many seconds it skipped.",
      note: "Narration generated with a clone of my own voice.",
    },
    role: "Sole builder: component design, React + TypeScript, Canvas integration, deployment, Playwright tests and demo video.",
    tags: ["Power Apps (Canvas)", "PCF", "React", "TypeScript", "Fluent UI v9", "Dataverse", "Power Platform CLI", "Playwright"],
    repo: inspectionRepo,
    diagram: inspectionDiagram,
    screenshots: [
      { src: shot("app2-01-home"), alt: "App 2 home screen listing inspections from both apps, across a range of risk levels.", caption: "Same data, same screens: inspections from both apps side by side." },
      { src: shot("app2-12-sixth-level"), alt: "Checklist drawn by the React code component with a branch open to level six, and a live risk panel at 100 out of 100, Critical, explaining every point.", caption: "The sixth level appears and scores. The checklist and live risk panel are one code component." },
      { src: shot("app2-11-compound-rule"), alt: "Checklist component with a score of 75, and a compound rule listed with its bonus under Why this score.", caption: "A compound rule adds its bonus, and it's a row in Dataverse, not a formula." },
      { src: shot("app2-13-annotator"), alt: "PhotoAnnotator code component with a numbered marker, an arrow, a box and a freehand arc on a photo of a spanner, and a toolbar of tools and colours.", caption: "The PhotoAnnotator component: numbered markers, arrows, boxes, freehand and notes." },
      { src: shot("app2-14-annotated-saved"), alt: "Photo screen showing the annotated copy, with a note that the original photo is unchanged and the marks stay editable.", caption: "Marks save as data and burned into a copy. The original photo stays as it was." },
      { src: shot("app2-15-review"), alt: "Review screen listing answers, the contributing questions and how the score reached 100, Critical.", caption: "Review reads the component's outputs: 20 visible questions, not the whole template." },
    ],
    shotsNote: "From the Playwright runs against the published app. All sites, equipment and inspections are fictional sample data.",
    blog: { title: "When to Use Code Components in Canvas Apps", url: "https://thefusionplatform.wordpress.com/2026/10/19/when-to-use-code-components-in-canvas-apps/" },
    related: "canvas-equipment-inspections",
  },
];

// Published posts on The Fusion Platform (from the blog archive). Add new posts at the top.
export const writing = [
  {
    title: "When to Use Code Components in Canvas Apps",
    url: "https://thefusionplatform.wordpress.com/2026/10/19/when-to-use-code-components-in-canvas-apps/",
    date: "19 October 2026",
  },
  {
    title: "Learning pro-code isn’t leaving low-code",
    url: "https://thefusionplatform.wordpress.com/2026/10/17/learning-pro-codeisnt-leavinglow-code/",
    date: "17 October 2026",
  },
  {
    title: "Stuck on a Power Platform build? Open the right tool",
    url: "https://thefusionplatform.wordpress.com/2026/10/14/stuck-on-a-power-platform-build-open-the-right-tool/",
    date: "14 October 2026",
  },
  {
    title: "Dataverse vs SharePoint Lists: How to Choose",
    url: "https://thefusionplatform.wordpress.com/2026/10/06/dataverse-vs-sharepoint-lists-how-to-choose/",
    date: "6 October 2026",
  },
  {
    title: "Power Apps Performance Killers — And How to Fix Them",
    url: "https://thefusionplatform.wordpress.com/2026/03/21/power-apps-performance-killers-and-how-to-fix-them/",
    date: "21 March 2026",
  },
  {
    title: "Power Apps: Low-Code vs Pro-Code — Where’s the Line?",
    url: "https://thefusionplatform.wordpress.com/2026/03/14/155/",
    date: "14 March 2026",
  },
  {
    title: "Microsoft Power Platform: The Business Game Changer",
    url: "https://thefusionplatform.wordpress.com/2025/08/03/microsoft-power-platform-the-business-game-changer/",
    date: "3 August 2025",
  },
];
