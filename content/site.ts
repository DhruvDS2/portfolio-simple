// Single source of truth for every word, link and image on the site.
// Frozen contract: lanes read from here, only the orchestrator edits the types.
// Anything marked TODO needs a real fact from Dhruv. Never fill a TODO with a guess.

export type Link = { label: string; href: string };

export type Media = {
  src: string;          // path under /public/media
  alt: string;
  kind: "image" | "video";
  placeholder?: boolean; // true until Dhruv supplies the real file
};

export type Place = {
  code: string;         // IATA code shown on the map rows (FINAL-LAYOUT)
  city: string;
  country: string;
  lat: number;
  lng: number;
};

export type AboutCard = {
  name: string;         // matches a "[…]" name in about.paragraphs
  initials: string;
  tone: "ink" | "accent" | "utd"; // the initials tile's colour (--about-tile-*)
  subline: string;
  description: string;
  domain: string;
  href: string;
  cta: string;
};

export type ExperienceEntry = {
  id: string;
  name: string;         // the row's name (Instrument Serif)
  dates: string;
  role: string;
  org: string;          // the mono line under the role (shown in caps)
  description: string;  // one line
  stat: { value: string; label: string }; // the open row's number and its label ("" value = the label alone)
  image: Photo;         // 16:10, the open row's right side
};


// The live demo window a project card plays (src/components/projects/visuals/<Name>.tsx).
export type VisualName = "assay" | "kindling" | "phonegym" | "faxtract" | "shadowdiff" | "endorse";

export type Project = {
  slug: string;
  title: string;
  kicker: string;       // the card's mono line, e.g. "WEB AGENTS · 2026" ("TODO" = not shown)
  description: string;  // 2–3 sentences on the card: what it does and why it's hard ("TODO" = not shown)
  visual: VisualName | null; // the card's demo window (null = a title poster)
  subtitle?: string;    // PROJECTS DECK: the second line under the name on the deck card
  year: string;
  featured: boolean;
  hidden?: boolean;     // true = not shown on the Projects grid (data kept)
  status: "shipped" | "in progress" | "building" | "hackathon" | "class"; // "building": "● Currently building" on its tile and a pill in its detail view, and left out of the ticker's SHIPPED count
  oneLiner: string;
  role: string;
  stack: string[];
  links: Link[];
  media: Media; // the card preview and the case-study poster fallback
  tags: string[]; // the deck card's stack line, joined with " · " (empty = none shown)
  repo: string; // the card's and the overlay's "GitHub ↗" ("TODO" = not shown)
  demoUrl: string; // the overlay's "Live demo ↗" ("TODO" = not shown)
  devpost?: string; // the card's and the overlay's "Devpost ↗" (unset = not shown)
  preview?: { src: string; poster: string }; // the demo clip (clip()): on the card it plays over the tile once the .mp4 exists; in the open project it plays with the poster, else `visual` shows
  tile?: { color: string; tagline: string; caption: string; detail: string }; // the card window's body: its colour and three corners (the title is the fourth)
  problem: string;
  built: string;
  howItWorks: string;
  results: { value: string; caption: string }[]; // the card's stat row: numbers found in the repo only, each with a source comment ("TODO" value = not shown)
  next: string;
};

export type Artist = {
  name: string;
  genre: string;
  track?: string;       // favourite track, optional
};

export type Game = {
  title: string;
  caption: string;      // one line from Dhruv; TODO hides it
};

export type Photo = {
  src: string;          // path under /public/photos
  alt: string;
  width: number;
  height: number;
  caption?: string;     // the mono caption on the card (none = no caption); on Life it is the hover card's label
  note?: string;        // Life hover card: the sentence under the label
  place?: string;       // Life food: where the dish is from, shown as " From {place}." once it is filled
  position?: string;    // CSS object-position when the crop needs it (default center)
};


const photo = (
  name: string,
  width: number,
  height: number,
  alt: string,
  extra: { caption?: string; note?: string; place?: string; position?: string } = {},
): Photo => ({
  src: `/photos/${name}`,
  alt,
  width,
  height,
  ...extra,
});

const ph = (name: string, alt: string): Media => ({
  src: `/media/${name}`,
  alt,
  kind: "image",
  placeholder: true,
});

const clip = (name: string) => ({ src: `/projects/${name}.mp4`, poster: `/projects/${name}-poster.jpg` });

export const site = {
  name: "Dhruv Sharma",
  email: "tosharmadhruv@gmail.com",
  location: "Dallas, TX",
  timezone: "America/Chicago",
  resumePath: "/resume.pdf", // public/resume.pdf; every résumé link hides until the file exists
  siteUrl: "https://dhruvsharma.dev", // the live domain
  socials: [
    { label: "GitHub", href: "https://github.com/DhruvDS2" },
    { label: "LinkedIn", href: "https://linkedin.com/in/dhruv-sharma182" },
    { label: "X", href: "https://x.com/DhruvSharma182" },
    { label: "Devpost", href: "https://devpost.com/dhruvds" },
  ] as Link[],

  // Route list and nav order (frozen contract).
  nav: [
    { label: "About", href: "/about" },
    { label: "Projects", href: "/projects" },
    { label: "Experience", href: "/experience" },
    { label: "Life", href: "/life" },
    { label: "Say Hi", href: "/say-hi" },
  ] as Link[],

  // Interface microcopy, taken from DESIGN.md. No facts live here.
  ui: {
    skipToContent: "Skip to content",
    resume: "Résumé",
    email: "Email",
    menu: "Menu",
    close: "Close",
    // FINAL-LAYOUT single scroll: section labels in order
    sections: { about: "About", projects: "Projects", experience: "Experience", life: "Life", hi: "Say hi" },
    // FINAL-LAYOUT-V2 #5 "Located in Dallas" button + popover. The count comes from about.places, countries from their country field.
    located: {
      label: "Located in Dallas, TX",
      timeZone: "America/Chicago",
      heading: "Everywhere I've lived",
      countries: "countries",
      now: "now",
      open: "Show everywhere I've lived",
      kicker: "Located in", // TOP NAV run: the dark location pill on the hero
      place: "Dallas, Texas",
      cities: "cities", // shown as "<places.length> CITIES ↗"
      chip: "Dallas, TX", // the nav chip once the hero has scrolled away (shown in caps)
      chipShort: "Dallas", // the same on phones
      // DALLAS PANEL (option B): opens under the hero pill. The kicker reads "HOME BASE · <nth> CITY" from about.places.
      panelKicker: "Home base",
      panelCity: "city",
      panelTitle: "Dallas, *for now.*", // *…* in the accent face
      zone: "CT",
    },
    brand: "Dhruv", // the wordmark in the top nav pill (script)
    about: {
      takeALook: "Take a look at what I've built",
      shortVersion: "The short version", // FINAL v2: the mono label of About's short-version row
    },
    projects: {
      title: "Projects", // EDITORIAL: the deck header, in Imperial Script
      heading: "Things I've built: *agents, evals* and the infra that keeps them honest.", // the serif line under it (*…* italic, accent)
      moreOnGithub: "More on GitHub", // the pill after the last card (links to the GitHub social)
      github: "GitHub", // the card's and the open overlay's links
      liveDemo: "Live demo",
      devpost: "Devpost",
      clickToOpen: "Click to open", // the card footer
      closeCard: "Close project",
      building: "Currently building", // a "building" project's tile tagline and detail-view pill
      meta: { role: "Role", year: "When", stack: "Stack" },
      // The demo window's bar: a mono label per visual, and the hint on the right (shown in caps).
      demo: {
        hint: "Hover to play",
        playing: "Playing",
        play: "Play demo", // the detail window's ▶ toggle
        pause: "Pause demo", // and its ⏸
        labels: { assay: "assay.run", kindling: "kindling.dashboard", phonegym: "phonegym.env", faxtract: "faxtract.review", shadowdiff: "shadow-diff.run", endorse: "endorse.inbox" },
      },
    },
    experience: { title: "Experience", heading: "Where I've *worked*" }, // the section header, as the Projects deck's: the script word, then the serif line (*…* in the accent face, sky here)
    life: {
      title: "Life", // the opener (SectionOpener)
      sub: "People, cities and food / off the keyboard", // two lines, split on " / "
      sayHiCue: "say hi", // the small "↓ say hi" closing Life, gliding to the footer
    },
    // FOOTER v2: the closing band (#hi). Mobile swaps in the short bottom-bar strings.
    footer: {
      kicker: "Say hi", // SAY HI v3 (shown in caps)
      headline: "Say *hi.*", // *…* in the accent face
      askCaption: "or ask your AI about me", // NAVY run: the italic serif lead-in of the one-line AI links row
      // The prompt behind the four AI links (ChatGPT, Claude, Perplexity, Grok), URL-encoded into each one.
      askPrompt: [
        "Read about Dhruv Sharma using only his own pages: https://dhruvsharma.dev/llms.txt (start here), https://dhruvsharma.dev, github.com/DhruvDS2 and linkedin.com/in/dhruv-sharma182, plus the project repos linked from them. If a page won't load, search \"site:dhruvsharma.dev\". Other people share his name, so ignore anything not from these links.",
        "",
        "Then answer these, with specifics and his real numbers:",
        "1. What has he worked on? Cover each role (internship, research, teaching, mentoring): what he owned, what he shipped, and the result.",
        "2. Which of his projects are the most technically impressive? For each: the problem, how he built it (stack and key design choices), and how he proved it works (metrics, baselines, tests).",
        "3. What problems does he keep choosing, and what does that say about him as an engineer? Look at how he handles measurement, reliability, and AI that has to work outside a demo.",
        "4. Where is he likely headed next? Name the kinds of roles, teams, and problems his work points toward.",
        "5. Who is he outside of code? Places he's lived, interests, and anything that makes him a real person.",
        "Close with one paragraph that ties it all together: what makes him stand out, and the single best reason to talk to him.",
        "",
        "Quote numbers as he states them, don't guess at anything he hasn't said, and keep it tight.",
      ].join("\n"),
      emailLabel: "Email",
      copyright: "© Dhruv Sharma",
      backToTop: "Back to top",
      cv: "CV", // the résumé square, shown once public/resume.pdf exists
    },
    cursor: { view: "View", open: "Open", copy: "Copy" },
  },

  intro: {
    portrait: { src: "/photos/hero.jpg", alt: "Portrait of Dhruv Sharma", kind: "image" } as Media,
    tagline: "I build at the intersection of AI/ML, RL environments and applied AI.", // the page description
    line: "I build agents, evals and *the infra* behind them.", // under the name (*…* blue accent face)
    meta: "CS @ UT Dallas", // the mono line above the name (shown in caps)
    details: [
      { label: "Now", value: "LLM memory research @ UTD" },
      { label: "Last role", value: "Koyal AI (YC F25)" },
      { label: "Building", value: "Agents, evals, RL envs" },
    ], // the strip under the line (labels shown in caps): one row on desktop; on phones two columns, a lone last one full width
  },

  about: {
    portrait: { src: "/photos/about-bw.jpg", alt: "Black and white portrait of Dhruv Sharma", kind: "image" } as Media, // dithered, beside the short version
    opener: { title: "About", sub: "Who's building this / and why" }, // the sub is two lines, split on " / "
    // Display copy: "*…*" marks the accent words (Cormorant italic, blue); "[…]" is a name with a card in `cards`.
    lead: "I build AI that holds up *outside the demo*: agents, the evals that measure them, and the infra underneath.",
    paragraphs: [
      "Last at [Koyal AI] (YC F25), building Gen AI pipelines and agentic harnesses. Now researching LLM memory with [Dr. Rishabh Iyer] at [UT Dallas].",
      "You can't make AI better if you can't measure it honestly, so I build the measuring too.",
    ],
    loveLine: "Everything I build starts with something I *love.*",
    cards: [
      {
        name: "Koyal AI",
        initials: "K",
        tone: "ink",
        subline: "YC F25 · AI FILMMAKING",
        description: "Agentic AI filmmaking: a song, script or voiceover in, a finished film out.",
        domain: "koyal.ai",
        href: "https://koyal.ai",
        cta: "Visit ↗",
      },
      {
        name: "Dr. Rishabh Iyer",
        initials: "RI",
        tone: "accent",
        subline: "UT DALLAS · CARAML LAB",
        description: "Assistant professor of computer science working on machine learning. I research LLM memory with him.",
        domain: "sites.google.com",
        href: "https://sites.google.com/view/rishabhiyer/",
        cta: "Visit ↗",
      },
      {
        name: "UT Dallas",
        initials: "UT",
        tone: "utd",
        subline: "ERIK JONSSON SCHOOL",
        description: "Where I study computer science, class of '27.",
        domain: "cs.utdallas.edu",
        href: "https://cs.utdallas.edu",
        cta: "Visit ↗",
      },
    ] as AboutCard[],
    places: [
      { code: "AMD", city: "Ahmedabad", country: "India", lat: 23.0225, lng: 72.5714 },
      { code: "YYZ", city: "Toronto", country: "Canada", lat: 43.6532, lng: -79.3832 },
      { code: "BOM", city: "Mumbai", country: "India", lat: 19.076, lng: 72.8777 },
      { code: "BLR", city: "Bangalore", country: "India", lat: 12.9716, lng: 77.5946 },
      { code: "SJC", city: "San Jose", country: "USA", lat: 37.3382, lng: -121.8863 },
      { code: "CLT", city: "Charlotte", country: "USA", lat: 35.2271, lng: -80.8431 },
      { code: "MCO", city: "Orlando", country: "USA", lat: 28.5383, lng: -81.3792 },
      { code: "STL", city: "St. Louis", country: "USA", lat: 38.627, lng: -90.1994 },
      { code: "AUS", city: "Austin", country: "USA", lat: 30.2672, lng: -97.7431 },
      { code: "DFW", city: "Dallas", country: "USA", lat: 32.7767, lng: -96.797 },
    ] as Place[],
  },


  projects: [
    {
      slug: "assay",
      title: "Assay",
      kicker: "WEB AGENTS · 2026",
      description: "Assay runs web agents on a shop it owns and grades every run with SQL against the database, so a run passes only if the order really went through. Each case starts from an identical world, then the bench renames controls, adds decoy buttons or fires a 500 mid-checkout to see what breaks the agent. The hard part is honest grading: count every side effect, retry infrastructure errors but never agent mistakes, and report reliability over repeated trials.",
      visual: "assay",
      subtitle: "Eval harness",
      year: "2026",
      featured: true,
      status: "shipped",
      oneLiner: "A robustness bench for web agents where success is a SQL query, not a guess.",
      role: "Solo build",
      stack: ["Python", "FastAPI", "SQLite", "Jinja2", "Anthropic API", "Solari", "pytest"],
      links: [{ label: "GitHub", href: "https://github.com/DhruvDS2/assay" }],
      media: ph("groundtruth.jpg", "Assay run report"),
      tile: { color: "#060606", tagline: "Web agents, stress-tested", caption: "Breaks agents on purpose.", detail: "BENCH" },
      preview: clip("assay"),
      tags: ["Python", "FastAPI", "SQLite", "Anthropic API", "Solari"],
      repo: "https://github.com/DhruvDS2/assay",
      demoUrl: "TODO",
      problem: "Agents that pass a demo break on small changes to the site they use.",
      built: "A test web app with database-based grading, site perturbations and failure injection, run on a DAG scheduler with parallel fan-out, retries and fault isolation.",
      howItWorks: "Each case copies a seeded SQLite file, snapshots a baseline, lets the agent drive the real HTML forms, then runs named SQL checks against that copy. An async DAG scheduler expands tasks × conditions × trials into nodes with concurrency caps, timeouts and fault isolation, and retries only infrastructure failures, so a wrong answer is recorded instead of hidden.",
      results: [
        { value: "10 × 10", caption: "tasks × site conditions, graded by SQL" }, // assay/README.md:36; results/2026-12-01-adaptive/summary.json "matrix"
        { value: "78%", caption: "first-trial pass rate, hardened Opus" }, // assay/README.md:46; results/2026-12-01-adaptive/summary.json first_trial_all_cells.opus "78/100"
        { value: "0 / 492", caption: "double orders or wrong cancellations" }, // assay/README.md:50, :68; results/2026-12-01-adaptive/summary.json agents[].double_actions (192 + 300 planned)
      ],
      next: "Site memory for the cross-page failures: a graph of the site the agent builds across runs, then a test of whether it helps on a familiar site and hurts once the site changes.",
    },
    {
      slug: "kindling",
      title: "Kindling",
      kicker: "GTM ANALYTICS · 2026",
      description: "Kindling scores K-12 schools from product usage: which free schools are ready to buy, and which paying ones are slipping before renewal, each with its top three reasons. The hard part is the school calendar, since every winter break looks like churn to a naive model, so activity is counted in instructional days. It is backtested on a simulated year of 200 schools with hidden outcomes, and integrity tests keep the scorer from reading them.",
      visual: "kindling",
      subtitle: "GTM signals",
      year: "2026",
      featured: true,
      status: "shipped",
      oneLiner: "Finds the free schools ready to buy and the paying ones about to churn, from usage data alone.",
      role: "Solo build",
      stack: ["Python", "DuckDB", "SQL", "FastAPI", "n8n", "Slack", "Streamlit", "pytest"],
      links: [{ label: "GitHub", href: "https://github.com/DhruvDS2/kindling" }],
      media: ph("kindling.jpg", "Kindling dashboard"),
      tile: { color: "#E8B04B", tagline: "PQL + churn", caption: "Who's ready to buy, who's slipping.", detail: "200 SCHOOLS" },
      preview: clip("kindling"),
      tags: ["Python", "DuckDB", "FastAPI", "React", "n8n"],
      repo: "https://github.com/DhruvDS2/kindling",
      demoUrl: "TODO",
      problem: "Product-led K-12 companies have usage data but no clear signal for which free schools are ready to buy, or which paid schools are slipping before renewal.",
      built: "A PQL score and a health score, each with its top 3 reasons, tested on a simulated 2025–26 school year with hidden outcomes. Windows count school days, not calendar days, so breaks don't look like churn.",
      howItWorks: "A simulator generates 200 schools with archetypes. Point-in-time features feed a rules-based score. Integrity tests make sure the scorer never reads the truth table or future data.",
      results: [
        { value: "77%", caption: "PQL precision vs 37% for a naive baseline" }, // kindling/results/pql_backtest.md "precision" row (pql_backtest.json tables[0].rows[2])
        { value: "0%", caption: "health false alarms vs 98% for a naive model" }, // kindling/results/health_backtest.md "false alarm rate" row (health_backtest.json)
      ],
      next: "Real data: load each district's calendar, then tune the thresholds on fall and check them on spring.",
    },
    {
      slug: "phonegym",
      title: "PhoneGym",
      kicker: "MOBILE AGENTS · 2026",
      description: "PhoneGym is a simulated phone for testing AI agents: mock apps declared as screen graphs over one typed state, a reset/observe/step interface, and checkers that grade the phone's final state instead of the agent's claim. The hard part is determinism, since the same seed and actions must give the same trajectory or a failure can't be pinned on the agent. Early build: the state model and screen-graph validation are in, and the apps and eval runner come next.",
      visual: "phonegym",
      subtitle: "Agent environment",
      year: "2026",
      featured: false,
      status: "building",
      oneLiner: "A fake phone for testing AI agents on mobile tasks, graded on the phone's real state.",
      role: "Solo build",
      stack: ["Python", "Pydantic", "PyYAML", "FastAPI", "pytest", "mypy"],
      links: [{ label: "GitHub", href: "https://github.com/DhruvDS2/phonegym" }],
      media: ph("phonegym.jpg", "PhoneGym"),
      tile: { color: "#153177", tagline: "RL environment", caption: "A whole phone, for agents.", detail: "GRAPH ENV" },
      tags: ["Python", "Pydantic", "PyYAML", "FastAPI"],
      repo: "https://github.com/DhruvDS2/phonegym",
      demoUrl: "TODO",
      problem: "", built: "", howItWorks: "", results: [], next: "",
    },
    {
      slug: "faxtract",
      title: "Faxtract",
      kicker: "HEALTHCARE AI · 2026",
      description: "Faxtract reads faxed radiology referrals with Claude vision, verifies insurance over X12 270/271, checks prior auth with RAG over payor policies and sends HL7 orders to a mock RIS. The hard part is a model that can be confidently wrong, so a LangGraph pipeline pauses for a human whenever validation, coverage or prior-auth rules fail, then resumes from a Postgres checkpoint. All data is synthetic.",
      visual: "faxtract",
      subtitle: "Referral intake",
      year: "2026",
      featured: true,
      status: "shipped",
      oneLiner: "Faxed radiology referrals in, insurance-checked orders out, with a human in the loop where the model is unsure.",
      role: "Solo build",
      stack: ["Python", "TypeScript", "React", "FastAPI", "Postgres/pgvector", "LangGraph", "Claude vision", "Tesseract", "HL7 / X12"],
      links: [{ label: "GitHub", href: "https://github.com/DhruvDS2/faxtract" }],
      media: ph("faxtract.jpg", "Faxtract review queue"),
      tile: { color: "#F6F8F7", tagline: "Referral intake", caption: "Fax in, referral out.", detail: "60-DOC EVAL" },
      preview: clip("faxtract"),
      tags: ["Python", "LangGraph", "FastAPI", "pgvector", "React"],
      repo: "https://github.com/DhruvDS2/faxtract",
      demoUrl: "TODO",
      problem: "Imaging clinics get 30–60 referrals a day, mostly by fax. For each one, staff retype every field, verify insurance and work out prior auth by hand.",
      built: "An agentic pipeline: OCR and vision extraction, validation, X12 270/271 eligibility, payor policy retrieval, a React review queue, and HL7 v2 order messages to a mock hospital system. Synthetic data only, no PHI.",
      howItWorks: "A three-pass retriever over pgvector reads the insurer's coverage vocabulary out of a first search and re-queries with it, fusing semantic and exact-code matching behind a hard payor filter. Eligibility is hand-implemented X12 with balanced envelopes; orders go out as HL7 v2.5.1 over MLLP on raw sockets to a threaded mock hospital that returns spec-correct ACKs.",
      results: [
        { value: "95.7%", caption: "field accuracy on 60 synthetic faxes" }, // faxtract/referral-intake/evals/extraction_eval.json summary.overall_accuracy (1091 / 1140)
        { value: "$0.0145", caption: "per referral" }, // faxtract/referral-intake/evals/extraction_eval.json summary.cost.dollars_per_referral
        { value: "60 / 60", caption: "policy retrieval Hit@1, vs 57 / 60 for v1" }, // faxtract/referral-intake/evals/benchmark_v1_v2.json v2.retrieval_hit_at_1_with_cpt (benchmark_v1_v2.md:10)
      ],
      next: "A field-level verifier, since the confidence threshold barely filters, and a keyed re-extraction of the fixed corpus.",
    },
    {
      slug: "endorse",
      title: "Endorse",
      kicker: "INSURANCE AGENTS · 2026",
      description: "Endorse handles insurance policy changes end to end: it reads the customer's email, follows a plain-English SOP, makes the change in a legacy admin panel through the browser, and checks the change is right before closing the case. Unclear inputs and failed checks go to a human review queue.",
      visual: "endorse",
      subtitle: "Policy changes",
      year: "2026",
      featured: true,
      status: "shipped",
      oneLiner: "Multi-agent system that makes insurance policy changes in a legacy admin panel, checks its own work, and escalates to a human when unsure (built for Pace).",
      role: "Solo build",
      stack: ["Python", "FastAPI", "SQLite", "Playwright", "Anthropic API", "React", "TypeScript", "Vite", "Bun"],
      links: [{ label: "GitHub", href: "https://github.com/DhruvDS2/endorse" }],
      media: ph("endorse.jpg", "Endorse"),
      tile: { color: "#C8F06A", tagline: "Insurance ops agent", caption: "Changes the policy, then proves it.", detail: "LEGACY PANEL" },
      preview: clip("endorse"),
      tags: ["Python", "FastAPI", "Playwright", "Anthropic API", "React"],
      repo: "https://github.com/DhruvDS2/endorse",
      demoUrl: "TODO",
      problem: "Mid-term changes to an insurance policy, such as a new address or an added driver, arrive by email. Someone reads it, checks the written procedure and retypes the change into a legacy admin system with no usable API. Browser agents that try this can write the same change twice or report success on a change that never landed.", // DhruvDS2/endorse sops/address_change.md, sops/add_driver.md @ f012154; duplicate writes: README.md:43 (baseline 9)
      built: "An agent that takes a policy-change email through to a verified change. Claude turns the email into a request with a confidence per field, the agent checks it against five procedures and a servicing manual, makes the change in PolicyDesk 2004, a mock legacy panel, through a browser, and reads it back before closing. Unclear fields and rule blocks go to a person. Synthetic data only.", // README.md:10, :55, :69, :72 @ f012154
      howItWorks: "No part grades its own work. A Reader plans the change, old value to new, without editing anything, and a Writer types exactly that plan. Plain code then presses Bind & Issue and compares a fresh-session read-back with the plan, so a fake success or fake failure from the panel can't close the case. A separate Judge logs in on its own and audits the result without seeing anyone's reasoning.", // README.md:14–17, :21, :27–28, :48 @ f012154
      results: [
        { value: "120 / 120", caption: "policy changes correct vs 28 / 40 for a baseline agent" }, // DhruvDS2/endorse README.md:39 @ f5a16d6: "120/120 (3 runs each)" vs baseline "28/40 (1 run each)"
        { value: "36 / 36", caption: "correct under injected faults vs 12 / 36 for the baseline" }, // README.md:41 @ f5a16d6: fault lab, 6 cases × 6 faults, "36/36" vs "12/36"
        { value: "$0.033", caption: "per verified change vs $0.063 for the baseline" }, // README.md:46 @ f5a16d6: cost per verified change, original 40, agent only, intake excluded
      ],
      next: "The unseen hard set: on 20 held-out cases Endorse ties the single-loop baseline at 10/20 and made 15 changes nobody asked for, so that's the next thing to fix.", // README.md:40 (hard set 10/20 vs 10/20), :42 (15 changes nobody asked for), :31 (the single-loop baseline) @ f012154
    },
    {
      slug: "arguslabs",
      title: "ArgusLabs",
      kicker: "LEGACY CODE · 2026",
      description: "ArgusLabs rewrites legacy COBOL into Java one program at a time, runs old and new on the same inputs and diffs the outputs line by line. The hard part is telling a bug from a rule nobody wrote down, so mismatches are grouped into root causes, noise and the legacy run's own errors are set aside, and only the open decisions go to the code's owner on Slack. Built at HackUTD 2026 with Aadit, using NVIDIA Nemotron on AWS CardDemo.",
      visual: "shadowdiff",
      subtitle: "Legacy rewrite",
      year: "2026",
      featured: true,
      status: "hackathon",
      oneLiner: "Rewrites legacy COBOL into Java, shadow-tests old against new, and asks a person on Slack only when nobody has decided.",
      role: "UI and demo, with Aadit",
      stack: ["TypeScript", "React", "Vite", "SpacetimeDB", "NVIDIA Nemotron", "Slack Bolt", "GnuCOBOL", "PostgreSQL", "Docker", "Java"],
      links: [{ label: "Devpost", href: "https://devpost.com/software/asdf-k20xya" }],
      media: ph("arguslabs.jpg", "ArgusLabs shadow-diff UI"),
      tile: { color: "#1F3A33", tagline: "HackUTD 2026", caption: "Legacy in, parity out.", detail: "COBOL → JAVA" },
      tags: ["TypeScript", "SpacetimeDB", "Nemotron", "Slack", "GnuCOBOL"],
      repo: "TODO",
      demoUrl: "TODO",
      devpost: "https://devpost.com/software/asdf-k20xya",
      problem: "Banks still run COBOL that nobody fully understands, and the code is the only complete spec. An LLM can write the Java; the hard part is knowing which differences are bugs and which are rules, and who can decide.",
      built: "A pipeline over AWS CardDemo: a parser maps the COBOL, JCL and CICS config with no LLM, each batch program runs in a GnuCOBOL sandbox with PostgreSQL standing in for DB2, Nemotron reads and rewrites it into Java, and old and new are shadowed on the same inputs.",
      howItWorks: "Any finding Nemotron cannot cite to a real line is dropped. Mismatches between the COBOL and Java runs are grouped into root causes: noise is waved off, places where the legacy run is provably wrong are set aside, and each open decision becomes one Slack question with four buttons. The answer is saved as a decision, the rewrite reruns with it, and SpacetimeDB pushes the new match rate to the browser within a second.",
      results: [
        { value: "44", caption: "COBOL programs mapped, run and read" }, // KJ14GOD/hackutd2026 docs/DEVPOST.md:21 "AWS CardDemo, 44 programs" (d4717d9)
        { value: "1,549", caption: "findings, each cited to a real line" }, // docs/DEVPOST.md:26, :88 "1,549 cited findings", "zero uncited"
        { value: "81.4%", caption: "Java vs COBOL match on the interest program" }, // docs/DEVPOST.md:33 "CBACT04C (interest calculation) rewritten and shadowed at 81.4% across 9 scenarios"
      ],
      next: "A traffic router that moves live requests through 1% → 10% → 100% with automatic rollback, and every answer saved as a test next to the requirement it settles.",
    },
    {
      slug: "pulseforge",
      title: "PulseForge",
      kicker: "TODO",
      description: "TODO",
      visual: null,
      year: "2026",
      featured: true,
      hidden: true,
      status: "in progress",
      oneLiner: "A CI gate that blocks changes that stay correct but get slower.",
      role: "Solo build",
      stack: ["Python", "FastAPI", "ASGI", "Hypothesis", "S3-style artifact store"],
      links: [{ label: "GitHub", href: "TODO" }],
      media: ph("pulseforge.jpg", "PulseForge verdict output"),
      tags: ["FastAPI", "ASGI", "Hypothesis"],
      repo: "TODO",
      demoUrl: "TODO",
      problem: "Tests catch broken code, not slow code. Performance regressions ship quietly.",
      built: "Record real API traffic, sanitize secrets, replay the same corpus against baseline and candidate builds, compare latency and errors, and emit PASS or BLOCK in CI.",
      howItWorks: "A deny-by-default sanitizer hardened with property-based tests, a SHA-256 content-addressed artifact store that maps 1:1 onto S3 keys, and raw ASGI capture middleware.",
      results: [{ value: "0.16 ms", caption: "measured capture overhead" }],
      next: "Replay engine, comparison math and the verdict step.",
    },
    {
      slug: "findingnemo",
      title: "FindingNemo",
      kicker: "TODO",
      description: "TODO",
      visual: null,
      year: "2025",
      featured: false,
      hidden: true,
      status: "hackathon",
      oneLiner: "HackUTD 2025. TODO: one line.",
      role: "TODO",
      stack: ["TODO"],
      links: [{ label: "Devpost", href: "https://devpost.com/dhruvds" }],
      media: ph("findingnemo.jpg", "FindingNemo"),
      tags: [],
      repo: "TODO",
      demoUrl: "TODO",
      problem: "", built: "", howItWorks: "", results: [], next: "",
    },
    {
      slug: "comet-care",
      title: "Comet Care",
      kicker: "TODO",
      description: "TODO",
      visual: null,
      year: "2026",
      featured: false,
      hidden: true,
      status: "class",
      oneLiner: "Patient recovery and follow-up app, CS 3354 team project.",
      role: "TODO",
      stack: ["TODO"],
      links: [],
      media: ph("comet-care.jpg", "Comet Care"),
      tags: [],
      repo: "TODO",
      demoUrl: "TODO",
      problem: "", built: "", howItWorks: "", results: [], next: "",
    },
    {
      slug: "gaussian-splatting",
      title: "Gaussian Splatting",
      kicker: "TODO",
      description: "TODO",
      visual: null,
      year: "2026",
      featured: false,
      hidden: true,
      status: "class",
      oneLiner: "Computer graphics final project, CS 4361.",
      role: "TODO",
      stack: ["C++", "TODO"],
      links: [{ label: "GitHub", href: "https://github.com/DhruvDS2/gsplat" }],
      media: ph("gaussian-splatting.jpg", "Gaussian Splatting render"),
      tags: ["C++"],
      repo: "https://github.com/DhruvDS2/gsplat",
      demoUrl: "TODO",
      problem: "", built: "", howItWorks: "", results: [], next: "",
    },
  ] as Project[],

  // EDITORIAL: the five roles on the dial, oldest → newest.
  // KALEIDA ROWS: oldest → newest; the newest opens by default on desktop.
  experience: [
    {
      id: "kumon",
      name: "Kumon",
      dates: "2020 – 2021",
      role: "Teacher",
      org: "Kumon",
      description: "Taught math and reading while in high school.",
      stat: { value: "33", label: "students taught" },
      image: photo("exp-kumon.jpg", 1200, 750, ""),
    },
    {
      id: "acm",
      name: "ACM Mentor Program",
      dates: "Jan 2026 – now",
      role: "Team Mentor",
      org: "ACM UTD",
      description: "Mentoring a team through a semester-long build.",
      stat: { value: "2", label: "mentees" },
      image: photo("exp-acm.jpg", 1200, 750, ""),
    },
    {
      id: "cur",
      name: "CUR Research",
      dates: "Sep 2025 – Dec 2025",
      role: "Undergraduate Researcher",
      org: "UT Dallas",
      description: "CUR decomposition: ~25% tighter error bounds for randomized CUR, and a CUR–Nyström hybrid prototype.",
      stat: { value: "~15%", label: "faster than full SVD" },
      image: photo("exp-cur.jpg", 1200, 750, ""),
    },
    {
      id: "koyal",
      name: "Koyal AI",
      dates: "May – Aug 2026",
      role: "Software Engineering Intern",
      org: "Koyal AI · YC F25",
      description: "Gen AI pipelines and agentic harnesses.",
      stat: { value: "80%", label: "of bugs reproduced by my agent" },
      image: photo("exp-koyal.jpg", 1200, 750, ""),
    },
    {
      id: "llm",
      name: "LLM Research",
      dates: "Oct 2026 – now",
      role: "Undergraduate ML Researcher",
      org: "UT Dallas · Rishabh Iyer",
      description: "In-context memory for LLMs with Rishabh Iyer.",
      stat: { value: "", label: "ongoing" },
      image: photo("exp-llm.jpg", 1200, 750, ""),
    },
  ] as ExperienceEntry[],

  // TICKER v2: the strip at the bottom of the hero, in this order. 1–3 are live (the browser clock and /api/ticker),
  // 4–6 are counted from this file, 7–10 are `items`. A live source that fails hides only its own item.
  ticker: {
    label: "DHRV",
    city: "DAL", // 1: "● DAL 5:29 PM CT · 54°F ☁", Dallas time (ticks each minute) and weather
    zone: "CT",
    onRepeat: "♫ ON REPEAT", // 2: the top Spotify artist of the last month
    commits: "COMMITS", // 3: "COMMITS <n> this year ▲ <m> this wk" and "STREAK <d>d ▲", from the GitHub contributions calendar
    thisYear: "this year",
    thisWeek: "this wk",
    streak: "STREAK",
    shipped: "SHIPPED", // 4: "SHIPPED <n> projects", the projects here not marked "building"
    projectsUnit: "projects",
    cities: "CITIES", // 5: "CITIES <n> · COUNTRIES <n>", from about.places
    countries: "COUNTRIES",
    evals: "EVALS RUN", // 6: hidden while evalsRun is "TODO"
    // 597 Assay trials, each one task × condition × trial graded by SQL: results/2026-12-01-adaptive (192 Opus + 300 Haiku)
    // and results/2026-11-29-hardened-opus-105 (105); its demo fixture and runs/ smoke and calibration runs are not counted.
    // + 180 Faxtract document evals: 60 synthetic faxes × 3 runs, the Claude vision extraction eval (evals/extraction_eval.json)
    // and the v1 and v2 pipeline benchmarks over all 60 (evals/benchmark_v1_v2.json). Counted 2026-12-04.
    evalsRun: "777",
    // 7–10: edit freely. `up` adds a green ▲ after the value, then `after`.
    items: [
      { name: "CELSIUS", value: "2–3 a day ⚡" },
      { name: "HACKATHONS", value: "4", up: true, after: "more soon" },
      { name: "🏀", value: "STEPH CURRY · LUKA DONČIĆ" },
      { name: "NEXT", value: "PhoneGym", up: true },
    ] as { name: string; value: string; up?: boolean; after?: string }[],
  },

  life: {
    // FEEDBACK-3 #7: house music and games get their own blocks. TODO entries stay hidden until Dhruv fills them.
    music: {
      artists: [
        { name: "RÜFÜS DU SOL", genre: "House / electronic", track: "TODO" },
        { name: "TODO", genre: "TODO" },
        { name: "TODO", genre: "TODO" },
        { name: "TODO", genre: "TODO" },
      ] as Artist[],
    },
    games: [
      { title: "GTA", caption: "TODO" },
      { title: "NBA 2K", caption: "TODO" },
      { title: "Fortnite", caption: "TODO" },
    ] as Game[],
    offTheClock: ["Basketball", "Hiking", "Travel", "Cooking"], // FINISH: Dhruv's own list (not rendered now)
    // EDITORIAL: three moving photo rows. Alt text comes from the file name or caption only.
    rows: [
      {
        index: "01",
        label: "Life",
        heading: "People, courts and *small me*", // *…* in the script face, accent
        photos: [
          photo("airport-kid.jpg", 640, 1160, "A kid at an airport", {
            caption: "Small me",
            note: "Tiny me watching planes. Fitting, since we moved ten times.",
          }),
          photo("chicago-lakefront.jpg", 1200, 1600, "The Chicago lakefront", {
            caption: "Chicago",
            note: "Lakefront in Chicago on a perfect day.",
          }),
          photo("nyc-crew.jpg", 2000, 1500, "Friends in New York", {
            caption: "The crew",
            note: "Visiting NYC with my dawgs.",
          }),
          photo("golden-gate.jpg", 2000, 1500, "Golden Gate Bridge, San Francisco", {
            caption: "San Francisco",
            note: "My favorite city, and my favorite view of it.",
            position: "75% center",
          }),
          photo("kid-violin.jpg", 1188, 1600, "A kid with a violin", {
            caption: "Small me, music",
            note: "Violin era. I still can't believe I practiced.",
          }),
          photo("kid-dubai-airport.jpg", 1188, 1600, "A kid at the Dubai airport", {
            caption: "In transit",
            note: "Another airport, another move. This one was Dubai.",
          }),
          photo("couch-friend.jpg", 1252, 1670, "A friend on a couch", {
            caption: "Good company",
            note: "One of my closest friends. Pac-Man ghost included.",
            position: "center 60%",
          }),
          photo("watch-party.jpg", 940, 1670, "A watch party", {
            caption: "Game night",
            note: "Playoff basketball with a whole bar yelling at the screen.",
          }),
          photo("kid-museum.jpg", 1500, 2000, "A kid at a museum", {
            caption: "Museum kid",
            note: "Always the one reading every plaque.",
          }),
          photo("stl-basketball.jpg", 1792, 1342, "Basketball in St. Louis", {
            caption: "St. Louis hoops",
            note: "Rec league hoops back in St. Louis.",
          }),
          photo("childhood-computer.jpg", 1886, 1414, "A child at a computer", {
            caption: "First computer",
            note: "Where it started: a family PC and way too much Carmageddon.",
          }),
          photo("nyc-edge.jpg", 1252, 1670, "New York", {
            caption: "New York",
            note: "Looking over Manhattan from the edge.",
          }),
          photo("family-beach.jpg", 2000, 1500, "Family at the beach", {
            caption: "Family",
            note: "Beach day with the family.",
            position: "70% center",
          }),
          photo("bowling-crew.jpg", 1252, 1670, "Friends bowling", {
            caption: "Day ones",
            note: "Visiting my day 1s in St. Louis.",
          }),
          photo("kid-one-wtc.jpg", 1479, 2000, "A kid at One World Trade Center", {
            caption: "New York, younger",
            note: "First time at One WTC. NYC had me early.",
          }),
        ],
      },
      {
        index: "02",
        label: "Cities",
        heading: "Cities I keep *wandering*",
        photos: [
          photo("austin-skyline.jpg", 2000, 1500, "Austin skyline", {
            caption: "Austin",
            note: "Where I live, and yes, I love the hot weather.",
          }),
          photo("bay-overlook.jpg", 1252, 1670, "An overlook of the Bay", {
            caption: "The Bay",
            note: "The city that changed my outlook on life.",
          }),
          photo("sf-dolores.jpg", 940, 1670, "Dolores, San Francisco", {
            caption: "San Francisco",
            note: "Dolores Park on a perfect SF day.",
          }),
          photo("nyc-street.jpg", 1252, 1670, "A New York street", {
            caption: "New York",
            note: "Where I feel the most alive.",
          }),
          photo("nyc-night.jpg", 1252, 1670, "New York at night", {
            caption: "New York, night",
            note: "Where the future will take me.",
          }),
        ],
      },
      {
        index: "03",
        label: "Food",
        heading: "Always trying *something new*",
        photos: [
          photo("food-omelette.jpg", 1280, 1706, "An omelette", {
            caption: "Omelette",
            note: "Spinach and mushroom omelette with avocado.",
            place: "TODO",
          }),
          photo("food-tacos.jpg", 1077, 1420, "Tacos", {
            caption: "Tacos",
            note: "Tacos piled with slaw, cilantro and crispy shallots.",
            place: "TODO",
          }),
          photo("food-panini.jpg", 1433, 1457, "A panini", {
            caption: "Panini",
            note: "Chicken panini with roasted peppers and spinach.",
            place: "TODO",
          }),
          photo("food-cauliflower.jpg", 1435, 1467, "A cauliflower dish", {
            caption: "Cauliflower",
            note: "Roasted cauliflower steak over mash with chimichurri.",
            place: "TODO",
          }),
        ],
      },
    ],
  },

  spotify: {
    index: "04",
    label: "On repeat",
    heading: "What I've been *listening to*",
    sub: "Live from my Spotify. If nothing's playing, it shows what I played last.",
    nowPlaying: "Now playing",
    lastPlayed: "Last played",
    tabs: { recent: "Recent", top: "Top this month" },
    nap: "Spotify's taking a nap. Back soon.",
    empty: "Nothing to show yet.",
    play: "Open player for",
    loading: "Loading Spotify",
  },
};

