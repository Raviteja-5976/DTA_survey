# DevTrack V2: expert question review sheet

**For:** independent content, language and fairness reviewers (see `docs/v2/V2_EXPERT_REVIEW_GUIDE.md` first)
**Generated from the repository** by `node src/v2/cli/reviewSheets.ts questions` (`--csv` gives a spreadsheet version with the same rows).
**Questions on this sheet:** 220 (every authored V2 question; all are DRAFT, none reviewed).

> The "Developer audit" column comes from a development-team read (`docs/v2/V2_QUESTION_BANK_QUALITY_AUDIT.md`). It is **not** an expert conclusion. It only sets the order of review. Please judge every question yourself, including P5 questions. All decision columns are deliberately empty.

## Reviewer record (fill in once per sheet)

| Field | Entry |
|---|---|
| Reviewer ID (code assigned by Anna; no names in shared copies) | |
| Review role (content / language and accessibility / fairness / measurement) | |
| Relevant expertise (one line) | |
| Date(s) of review | |
| Conflicts of interest (or "none") | |
| Questions reviewed (all / range) | |
| Sheet version (generator commit or date) | |

## Review priority

| Priority | Meaning | Questions |
|---|---|---|
| P1 | Developer audit found a confirmed wording/design defect | 13 |
| P2 | Developer audit could not decide: needs expert judgement | 29 |
| P3 | Developer audit raised a potential concern | 56 |
| P4 | In a developer-proposed near-duplicate group only | 32 |
| P5 | No developer-audit finding (still needs full review) | 90 |

## Columns to complete

- **Rel.** relevance of the question to its declared area/construct: 1 not relevant, 2 somewhat, 3 relevant, 4 highly relevant.
- **Clar.** clarity for a beginner college student: 1 unclear, 2 needs major change, 3 minor change, 4 clear.
- **Dec.** decision: **A** accept as is · **R** revise (give wording) · **X** retire · **?** unsure / needs discussion.
- **Rationale / suggested wording:** required for R, X and ?; optional for A.
- Also note, where relevant: double-barrelled, leading, jargon, fairness concern, or "similar to <ID>" (for similarity groups).

## Interest areas (career evidence: the only answers that decide career groups) — 109 questions

Area definitions (provisional, from `careerConfig.ts`):

- `ui_frontend` **Building web pages and apps**: Building screens people use in a web browser
- `visual_interaction_design` **Designing how products look and flow**: Designing how a product looks and flows; studying users
- `mobile_apps` **Phone and tablet apps**: Apps on phones: touch, device features and offline use
- `server_apis` **Behind-the-scenes app logic**: Behind-the-scenes logic, accounts, rules and connections between services
- `data_pipelines` **Moving and organising data**: Moving, cleaning and storing large amounts of data reliably
- `ml_modeling` **Teaching computers from examples**: Training and evaluating models that learn from data
- `ai_applications` **Building with existing AI tools**: Building products on existing AI models: integrating and evaluating them
- `cloud_infrastructure` **Online computers and networks**: Setting up servers, networks and capacity in the cloud
- `automation_reliability` **Automating work and keeping systems running**: Automating releases, monitoring and keeping systems running
- `security_defense` **Protecting systems and people**: Protecting systems; finding and fixing weaknesses
- `quality_testing` **Finding problems before users do**: Designing checks; finding problems before users do
- `embedded_hardware` **Devices, sensors and gadgets**: Devices, sensors and the physical world
- `low_level_systems` **How computers work underneath**: Operating systems, memory and raw performance
- `system_design` **Planning how large systems fit together**: How large systems fit together; trade-offs at scale
- `product_strategy` **Deciding what to build and why**: Deciding what to build and why; priorities

| # | ID | Question as shown to the student | Measures | Placed | Developer audit | Rel. | Clar. | Dec. | Rationale / suggested wording |
|---|---|---|---|---|---|---|---|---|---|
| 1 | `int_ui_frontend_1` | How much would you enjoy building the buttons, menus and pages that people click on a website? — Scale: Not at all / A little / Somewhat / Quite a lot / Very much | ui_frontend (high pole) | yes | P5 — |  |  |  |  |
| 2 | `int_ui_frontend_2` | How much would you enjoy changing how a web page reacts when someone types, clicks or scrolls? — Scale: Not at all / A little / Somewhat / Quite a lot / Very much | ui_frontend (high pole) | yes | P5 — |  |  |  |  |
| 3 | `int_visual_interaction_design_1` | How much would you enjoy sketching how the screens of an app should look and the order people move through them? — Scale: Not at all / A little / Somewhat / Quite a lot / Very much | visual_interaction_design (high pole) | yes | P1 C1-defect |  |  |  |  |
| 4 | `int_visual_interaction_design_2` | How much would you enjoy watching someone try an app and noting where they get confused? — Scale: Not at all / A little / Somewhat / Quite a lot / Very much | visual_interaction_design (high pole) | yes | P5 — |  |  |  |  |
| 5 | `int_mobile_apps_1` | How much would you enjoy making an app for a phone that uses things like the camera or touch gestures? — Scale: Not at all / A little / Somewhat / Quite a lot / Very much | mobile_apps (high pole) | yes | P4 C6-G07 |  |  |  |  |
| 6 | `int_mobile_apps_2` | How much would you enjoy working out how a phone app should behave when there is no internet connection? — Scale: Not at all / A little / Somewhat / Quite a lot / Very much | mobile_apps (high pole) | yes | P5 — |  |  |  |  |
| 7 | `int_server_apis_1` | How much would you enjoy creating the hidden rules that decide what happens when someone signs up or logs in to an app? — Scale: Not at all / A little / Somewhat / Quite a lot / Very much | server_apis (high pole) | yes | P4 C6-G11 |  |  |  |  |
| 8 | `int_server_apis_2` | How much would you enjoy connecting two different apps so they can share information with each other? — Scale: Not at all / A little / Somewhat / Quite a lot / Very much | server_apis (high pole) | yes | P5 — |  |  |  |  |
| 9 | `int_data_pipelines_1` | How much would you enjoy collecting messy information from many places and cleaning it so it can be used? — Scale: Not at all / A little / Somewhat / Quite a lot / Very much | data_pipelines (high pole) | yes | P1 C1-defect C6-G04 |  |  |  |  |
| 10 | `int_data_pipelines_2` | How much would you enjoy making sure large amounts of information are moved and stored without anything getting lost? — Scale: Not at all / A little / Somewhat / Quite a lot / Very much | data_pipelines (high pole) | yes | P5 — |  |  |  |  |
| 11 | `int_ml_modeling_1` | How much would you enjoy teaching a computer to recognise patterns by showing it many examples? — Scale: Not at all / A little / Somewhat / Quite a lot / Very much | ml_modeling (high pole) | yes | P4 C6-G06 |  |  |  |  |
| 12 | `int_ml_modeling_2` | How much would you enjoy testing how often a computer's predictions turn out to be right, and trying to improve them? — Scale: Not at all / A little / Somewhat / Quite a lot / Very much | ml_modeling (high pole) | yes | P1 C1-defect |  |  |  |  |
| 13 | `int_ai_applications_1` | How much would you enjoy building a helpful app feature that uses an existing AI chat or image tool? — Scale: Not at all / A little / Somewhat / Quite a lot / Very much | ai_applications (high pole) | yes | P4 C6-G01 |  |  |  |  |
| 14 | `int_ai_applications_2` | How much would you enjoy trying different instructions on an AI tool to find which gives the most useful answers? — Scale: Not at all / A little / Somewhat / Quite a lot / Very much | ai_applications (high pole) | yes | P5 — |  |  |  |  |
| 15 | `int_cloud_infrastructure_1` | How much would you enjoy setting up the online computers and storage that a website needs to run? — Scale: Not at all / A little / Somewhat / Quite a lot / Very much | cloud_infrastructure (high pole) | yes | P5 — |  |  |  |  |
| 16 | `int_cloud_infrastructure_2` | How much would you enjoy planning how a website could cope with many more visitors on a busy day? — Scale: Not at all / A little / Somewhat / Quite a lot / Very much | cloud_infrastructure (high pole) | yes | P4 C6-G03 |  |  |  |  |
| 17 | `int_automation_reliability_1` | How much would you enjoy making a repeated computer task run automatically so nobody has to do it by hand? — Scale: Not at all / A little / Somewhat / Quite a lot / Very much | automation_reliability (high pole) | yes | P5 — |  |  |  |  |
| 18 | `int_automation_reliability_2` | How much would you enjoy keeping watch over a running online service and getting it working again when it stops? — Scale: Not at all / A little / Somewhat / Quite a lot / Very much | automation_reliability (high pole) | yes | P1 C1-defect C6-G02 |  |  |  |  |
| 19 | `int_security_defense_1` | How much would you enjoy looking for weak spots that someone could use to break into an app? — Scale: Not at all / A little / Somewhat / Quite a lot / Very much | security_defense (high pole) | yes | P4 C6-G10 |  |  |  |  |
| 20 | `int_security_defense_2` | How much would you enjoy working out how to protect people's accounts and information from online attacks? — Scale: Not at all / A little / Somewhat / Quite a lot / Very much | security_defense (high pole) | yes | P5 — |  |  |  |  |
| 21 | `int_quality_testing_1` | How much would you enjoy trying an app in unusual ways to find problems before its users do? — Scale: Not at all / A little / Somewhat / Quite a lot / Very much | quality_testing (high pole) | yes | P5 — |  |  |  |  |
| 22 | `int_quality_testing_2` | How much would you enjoy writing a list of checks that confirm an app does what it promises? — Scale: Not at all / A little / Somewhat / Quite a lot / Very much | quality_testing (high pole) | yes | P4 C6-G09 |  |  |  |  |
| 23 | `int_embedded_hardware_1` | How much would you enjoy making a small device, like a sensor or a light, respond to the world around it? — Scale: Not at all / A little / Somewhat / Quite a lot / Very much | embedded_hardware (high pole) | yes | P4 C6-G05 |  |  |  |  |
| 24 | `int_embedded_hardware_2` | How much would you enjoy getting software to control a physical gadget, such as a small robot or a smart lamp? — Scale: Not at all / A little / Somewhat / Quite a lot / Very much | embedded_hardware (high pole) | yes | P5 — |  |  |  |  |
| 25 | `int_low_level_systems_1` | How much would you enjoy finding out how a computer shares its memory and time between many programs at once? — Scale: Not at all / A little / Somewhat / Quite a lot / Very much | low_level_systems (high pole) | yes | P2 C9-expert |  |  |  |  |
| 26 | `int_low_level_systems_2` | How much would you enjoy making a program run faster by changing how it uses the computer underneath? — Scale: Not at all / A little / Somewhat / Quite a lot / Very much | low_level_systems (high pole) | yes | P5 — |  |  |  |  |
| 27 | `int_system_design_1` | How much would you enjoy drawing a plan of how all the parts of a large app connect and work together? — Scale: Not at all / A little / Somewhat / Quite a lot / Very much | system_design (high pole) | yes | P5 — |  |  |  |  |
| 28 | `int_system_design_2` | How much would you enjoy comparing two ways of building a big system and deciding which trade-offs are better? — Scale: Not at all / A little / Somewhat / Quite a lot / Very much | system_design (high pole) | yes | P1 C3-defect |  |  |  |  |
| 29 | `int_product_strategy_1` | How much would you enjoy deciding which new feature an app should build first, and explaining why? — Scale: Not at all / A little / Somewhat / Quite a lot / Very much | product_strategy (high pole) | yes | P1 C1-defect C6-G08 |  |  |  |  |
| 30 | `int_product_strategy_2` | How much would you enjoy turning what users ask for into a plan for what a team builds next? — Scale: Not at all / A little / Somewhat / Quite a lot / Very much | product_strategy (high pole) | yes | P5 — |  |  |  |  |
| 31 | `int_ui_frontend_3` | How much would you enjoy making a web page look right on both a large screen and a small one? — Scale: Not at all / A little / Somewhat / Quite a lot / Very much | ui_frontend (high pole) | yes | P5 — |  |  |  |  |
| 32 | `int_ui_frontend_4` | How much would you enjoy turning a drawing of a web page into a real page that works in a browser? — Scale: Not at all / A little / Somewhat / Quite a lot / Very much | ui_frontend (high pole) | yes | P5 — |  |  |  |  |
| 33 | `int_ui_frontend_5` | How much would you enjoy making a website easier to use for someone who cannot use a mouse? — Scale: Not at all / A little / Somewhat / Quite a lot / Very much | ui_frontend (high pole) | yes | P5 — |  |  |  |  |
| 34 | `int_ui_frontend_6` | How much would you enjoy fixing a web page where a menu does not open the way people expect? — Scale: Not at all / A little / Somewhat / Quite a lot / Very much | ui_frontend (high pole) | yes | P5 — |  |  |  |  |
| 35 | `int_visual_interaction_design_3` | How much would you enjoy choosing the colours, text sizes and spacing that make an app pleasant to look at? — Scale: Not at all / A little / Somewhat / Quite a lot / Very much | visual_interaction_design (high pole) | yes | P5 — |  |  |  |  |
| 36 | `int_visual_interaction_design_4` | How much would you enjoy redesigning a confusing form so that people can fill it in without help? — Scale: Not at all / A little / Somewhat / Quite a lot / Very much | visual_interaction_design (high pole) | yes | P5 — |  |  |  |  |
| 37 | `int_visual_interaction_design_5` | How much would you enjoy making simple paper mock-ups of an app to test ideas with people? — Scale: Not at all / A little / Somewhat / Quite a lot / Very much | visual_interaction_design (high pole) | yes | P3 C3-concern |  |  |  |  |
| 38 | `int_visual_interaction_design_6` | How much would you enjoy asking people about their daily habits to understand what they need from an app? — Scale: Not at all / A little / Somewhat / Quite a lot / Very much | visual_interaction_design (high pole) | yes | P2 C9-expert |  |  |  |  |
| 39 | `int_mobile_apps_3` | How much would you enjoy making a phone app use the phone's location, for example to show nearby places? — Scale: Not at all / A little / Somewhat / Quite a lot / Very much | mobile_apps (high pole) | yes | P4 C6-G07 |  |  |  |  |
| 40 | `int_mobile_apps_4` | How much would you enjoy making an app work smoothly on many different phone models and screen sizes? — Scale: Not at all / A little / Somewhat / Quite a lot / Very much | mobile_apps (high pole) | yes | P5 — |  |  |  |  |
| 41 | `int_mobile_apps_5` | How much would you enjoy changing a phone app so that it uses less battery while it runs? — Scale: Not at all / A little / Somewhat / Quite a lot / Very much | mobile_apps (high pole) | yes | P5 — |  |  |  |  |
| 42 | `int_mobile_apps_6` | How much would you enjoy getting a phone app ready to be published in an app store? — Scale: Not at all / A little / Somewhat / Quite a lot / Very much | mobile_apps (high pole) | yes | P5 — |  |  |  |  |
| 43 | `int_server_apis_3` | How much would you enjoy writing the rules that check whether an online order is allowed to go through? — Scale: Not at all / A little / Somewhat / Quite a lot / Very much | server_apis (high pole) | yes | P4 C6-G11 |  |  |  |  |
| 44 | `int_server_apis_4` | How much would you enjoy making sure that two people booking the same seat at once do not cause a mistake? — Scale: Not at all / A little / Somewhat / Quite a lot / Very much | server_apis (high pole) | yes | P5 — |  |  |  |  |
| 45 | `int_server_apis_5` | How much would you enjoy building the hidden part of an app that sends a message to the right person when something happens? — Scale: Not at all / A little / Somewhat / Quite a lot / Very much | server_apis (high pole) | yes | P5 — |  |  |  |  |
| 46 | `int_server_apis_6` | How much would you enjoy designing how a shopping app keeps track of each person's basket behind the scenes? — Scale: Not at all / A little / Somewhat / Quite a lot / Very much | server_apis (high pole) | yes | P5 — |  |  |  |  |
| 47 | `int_data_pipelines_3` | How much would you enjoy combining information from several spreadsheets into one tidy, trustworthy table? — Scale: Not at all / A little / Somewhat / Quite a lot / Very much | data_pipelines (high pole) | yes | P4 C6-G04 |  |  |  |  |
| 48 | `int_data_pipelines_4` | How much would you enjoy deciding how a large collection of information should be organised so it is easy to find later? — Scale: Not at all / A little / Somewhat / Quite a lot / Very much | data_pipelines (high pole) | yes | P5 — |  |  |  |  |
| 49 | `int_data_pipelines_5` | How much would you enjoy tracing a wrong number in a report back through the information to where it came from? — Scale: Not at all / A little / Somewhat / Quite a lot / Very much | data_pipelines (high pole) | yes | P5 — |  |  |  |  |
| 50 | `int_data_pipelines_6` | How much would you enjoy preparing a large collection of information so that other people can use it in their own work? — Scale: Not at all / A little / Somewhat / Quite a lot / Very much | data_pipelines (high pole) | yes | P5 — |  |  |  |  |
| 51 | `int_ml_modeling_3` | How much would you enjoy choosing which examples to show a computer so that it learns fairly? — Scale: Not at all / A little / Somewhat / Quite a lot / Very much | ml_modeling (high pole) | yes | P3 C2-concern |  |  |  |  |
| 52 | `int_ml_modeling_4` | How much would you enjoy finding out why a computer that learned from examples keeps making the same kind of mistake? — Scale: Not at all / A little / Somewhat / Quite a lot / Very much | ml_modeling (high pole) | yes | P5 — |  |  |  |  |
| 53 | `int_ml_modeling_5` | How much would you enjoy running experiments to see whether more examples help a computer learn better? — Scale: Not at all / A little / Somewhat / Quite a lot / Very much | ml_modeling (high pole) | yes | P5 — |  |  |  |  |
| 54 | `int_ml_modeling_6` | How much would you enjoy teaching a computer to predict something, such as tomorrow's weather, from past records? — Scale: Not at all / A little / Somewhat / Quite a lot / Very much | ml_modeling (high pole) | yes | P4 C6-G06 |  |  |  |  |
| 55 | `int_ai_applications_3` | How much would you enjoy adding a feature to an app that summarises long text using an existing AI tool? — Scale: Not at all / A little / Somewhat / Quite a lot / Very much | ai_applications (high pole) | yes | P4 C6-G01 |  |  |  |  |
| 56 | `int_ai_applications_4` | How much would you enjoy checking whether an AI tool's answers are accurate before they are shown to users? — Scale: Not at all / A little / Somewhat / Quite a lot / Very much | ai_applications (high pole) | yes | P2 C9-expert |  |  |  |  |
| 57 | `int_ai_applications_5` | How much would you enjoy setting the limits on what an AI chat assistant in an app should say to users? — Scale: Not at all / A little / Somewhat / Quite a lot / Very much | ai_applications (high pole) | yes | P5 — |  |  |  |  |
| 58 | `int_ai_applications_6` | How much would you enjoy connecting an AI tool to a club's own documents so it can answer questions about them? — Scale: Not at all / A little / Somewhat / Quite a lot / Very much | ai_applications (high pole) | yes | P5 — |  |  |  |  |
| 59 | `int_cloud_infrastructure_3` | How much would you enjoy choosing where an app's information is stored online so it stays safe if one computer fails? — Scale: Not at all / A little / Somewhat / Quite a lot / Very much | cloud_infrastructure (high pole) | yes | P5 — |  |  |  |  |
| 60 | `int_cloud_infrastructure_4` | How much would you enjoy comparing the costs of different ways to run a website online? — Scale: Not at all / A little / Somewhat / Quite a lot / Very much | cloud_infrastructure (high pole) | yes | P5 — |  |  |  |  |
| 61 | `int_cloud_infrastructure_5` | How much would you enjoy making a website load quickly for visitors in many different countries? — Scale: Not at all / A little / Somewhat / Quite a lot / Very much | cloud_infrastructure (high pole) | yes | P5 — |  |  |  |  |
| 62 | `int_cloud_infrastructure_6` | How much would you enjoy deciding how much online computer power and storage a new app needs? — Scale: Not at all / A little / Somewhat / Quite a lot / Very much | cloud_infrastructure (high pole) | yes | P4 C6-G03 |  |  |  |  |
| 63 | `int_automation_reliability_3` | How much would you enjoy setting up checks that run automatically every time someone changes an app? — Scale: Not at all / A little / Somewhat / Quite a lot / Very much | automation_reliability (high pole) | yes | P2 C9-expert |  |  |  |  |
| 64 | `int_automation_reliability_4` | How much would you enjoy setting up alerts that warn a team before an online service runs into trouble? — Scale: Not at all / A little / Somewhat / Quite a lot / Very much | automation_reliability (high pole) | yes | P4 C6-G02 |  |  |  |  |
| 65 | `int_automation_reliability_5` | How much would you enjoy writing instructions that let a computer prepare a new workspace the same way every time? — Scale: Not at all / A little / Somewhat / Quite a lot / Very much | automation_reliability (high pole) | yes | P3 C2-concern |  |  |  |  |
| 66 | `int_automation_reliability_6` | How much would you enjoy investigating why an online service stopped, so that the same problem does not happen again? — Scale: Not at all / A little / Somewhat / Quite a lot / Very much | automation_reliability (high pole) | yes | P5 — |  |  |  |  |
| 67 | `int_security_defense_3` | How much would you enjoy imagining how a trickster might misuse an app, so the app can be made safer? — Scale: Not at all / A little / Somewhat / Quite a lot / Very much | security_defense (high pole) | yes | P3 C4-concern C6-G10 |  |  |  |  |
| 68 | `int_security_defense_4` | How much would you enjoy teaching people how to spot fake messages that try to steal their passwords? — Scale: Not at all / A little / Somewhat / Quite a lot / Very much | security_defense (high pole) | yes | P2 C9-expert |  |  |  |  |
| 69 | `int_security_defense_5` | How much would you enjoy checking who is allowed to see private information in an app, and closing any gaps? — Scale: Not at all / A little / Somewhat / Quite a lot / Very much | security_defense (high pole) | yes | P1 C1-defect |  |  |  |  |
| 70 | `int_security_defense_6` | How much would you enjoy following clues to work out how an attacker got into a computer system? — Scale: Not at all / A little / Somewhat / Quite a lot / Very much | security_defense (high pole) | yes | P5 — |  |  |  |  |
| 71 | `int_quality_testing_3` | How much would you enjoy checking that an app still works after someone changes it? — Scale: Not at all / A little / Somewhat / Quite a lot / Very much | quality_testing (high pole) | yes | P2 C9-expert |  |  |  |  |
| 72 | `int_quality_testing_4` | How much would you enjoy describing a problem so clearly that someone else can make it happen again and fix it? — Scale: Not at all / A little / Somewhat / Quite a lot / Very much | quality_testing (high pole) | yes | P5 — |  |  |  |  |
| 73 | `int_quality_testing_5` | How much would you enjoy deciding what "working correctly" should mean for an app before it is built? — Scale: Not at all / A little / Somewhat / Quite a lot / Very much | quality_testing (high pole) | yes | P2 C9-expert |  |  |  |  |
| 74 | `int_quality_testing_6` | How much would you enjoy comparing what an app actually does with what its instructions say it should do? — Scale: Not at all / A little / Somewhat / Quite a lot / Very much | quality_testing (high pole) | yes | P4 C6-G09 |  |  |  |  |
| 75 | `int_embedded_hardware_3` | How much would you enjoy reading measurements from a sensor, such as a thermometer, and using them in a small program? — Scale: Not at all / A little / Somewhat / Quite a lot / Very much | embedded_hardware (high pole) | yes | P3 C1-concern C6-G05 |  |  |  |  |
| 76 | `int_embedded_hardware_4` | How much would you enjoy making a gadget run for a long time on a small battery? — Scale: Not at all / A little / Somewhat / Quite a lot / Very much | embedded_hardware (high pole) | yes | P5 — |  |  |  |  |
| 77 | `int_embedded_hardware_5` | How much would you enjoy building a device that sends information about a garden or a room to a phone? — Scale: Not at all / A little / Somewhat / Quite a lot / Very much | embedded_hardware (high pole) | yes | P5 — |  |  |  |  |
| 78 | `int_embedded_hardware_6` | How much would you enjoy finding out why a small electronic gadget behaves differently from what you expected? — Scale: Not at all / A little / Somewhat / Quite a lot / Very much | embedded_hardware (high pole) | yes | P5 — |  |  |  |  |
| 79 | `int_low_level_systems_3` | How much would you enjoy learning what happens inside a computer from the moment you press the power button? — Scale: Not at all / A little / Somewhat / Quite a lot / Very much | low_level_systems (high pole) | yes | P2 C9-expert |  |  |  |  |
| 80 | `int_low_level_systems_4` | How much would you enjoy finding out exactly where a slow program spends its time? — Scale: Not at all / A little / Somewhat / Quite a lot / Very much | low_level_systems (high pole) | yes | P5 — |  |  |  |  |
| 81 | `int_low_level_systems_5` | How much would you enjoy building a tool that other programmers use to create their own programs? — Scale: Not at all / A little / Somewhat / Quite a lot / Very much | low_level_systems (high pole) | yes | P2 C2-concern C9-expert |  |  |  |  |
| 82 | `int_low_level_systems_6` | How much would you enjoy working out how a computer stores files so that they are not lost or damaged? — Scale: Not at all / A little / Somewhat / Quite a lot / Very much | low_level_systems (high pole) | yes | P5 — |  |  |  |  |
| 83 | `int_system_design_3` | How much would you enjoy deciding how a big app should be split into smaller parts that different teams can build? — Scale: Not at all / A little / Somewhat / Quite a lot / Very much | system_design (high pole) | yes | P5 — |  |  |  |  |
| 84 | `int_system_design_4` | How much would you enjoy planning how a large system should keep working when one of its parts breaks? — Scale: Not at all / A little / Somewhat / Quite a lot / Very much | system_design (high pole) | yes | P5 — |  |  |  |  |
| 85 | `int_system_design_5` | How much would you enjoy explaining to a team why a large system should be organised in a certain way? — Scale: Not at all / A little / Somewhat / Quite a lot / Very much | system_design (high pole) | yes | P2 C9-expert |  |  |  |  |
| 86 | `int_system_design_6` | How much would you enjoy setting rules that all the teams building one large system follow so the parts fit together? — Scale: Not at all / A little / Somewhat / Quite a lot / Very much | system_design (high pole) | yes | P5 — |  |  |  |  |
| 87 | `int_product_strategy_3` | How much would you enjoy talking with users to find out which problem bothers them most? — Scale: Not at all / A little / Somewhat / Quite a lot / Very much | product_strategy (high pole) | yes | P2 C9-expert |  |  |  |  |
| 88 | `int_product_strategy_4` | How much would you enjoy deciding what the first, simple version of a new app should include and leave out? — Scale: Not at all / A little / Somewhat / Quite a lot / Very much | product_strategy (high pole) | yes | P4 C6-G08 |  |  |  |  |
| 89 | `int_product_strategy_5` | How much would you enjoy checking whether a new feature actually helped the people it was built for? — Scale: Not at all / A little / Somewhat / Quite a lot / Very much | product_strategy (high pole) | yes | P5 — |  |  |  |  |
| 90 | `int_product_strategy_6` | How much would you enjoy helping designers, engineers and users agree on what to build next? — Scale: Not at all / A little / Somewhat / Quite a lot / Very much | product_strategy (high pole) | yes | P5 — |  |  |  |  |
| 187 | `cmp_ai_vs_ml` | Which of these sounds more interesting to you? — Options: Using an existing AI tool to build a helpful feature in an app {ai_applications/high} / Teaching a computer to spot patterns by training it on many examples {ml_modeling/high} / None of these | per option (see options) | no | P3 C7-concern C9-concern |  |  |  |  |
| 188 | `cmp_cloud_vs_devops` | Which of these sounds more interesting to you? — Options: Setting up the online computers and networks that an app runs on {cloud_infrastructure/high} / Making the steps of releasing an app update happen automatically and reliably {automation_reliability/high} / None of these | per option (see options) | no | P3 C7-concern C9-concern |  |  |  |  |
| 189 | `cmp_web_vs_mobile` | Which of these would you rather make? — Options: A website that people open in a browser {ui_frontend/high} / An app that people install on their phone {mobile_apps/high} / None of these | per option (see options) | no | P3 C7-concern C9-concern |  |  |  |  |
| 190 | `pick_activities` | Which of these would you like to try? Choose up to three, or "None of these". — Options: Designing the screens of an app {visual_interaction_design/high} / Tidying up a large, messy set of information {data_pipelines/high} / Protecting accounts from attackers {security_defense/high} / Finding problems in an app before it is released {quality_testing/high} / Making a small gadget react to light or movement {embedded_hardware/high} / Deciding which features an app should have {product_strategy/high} / None of these — (choose up to 3) | per option (see options) | no | P3 C9-concern |  |  |  |  |
| 194 | `cmp_sysprog_vs_sysarch` | Which of these would you rather spend an afternoon on? — Options: Making one part of a program run as fast as possible {low_level_systems/high} / Planning how many programs should connect into one large system {system_design/high} / None of these | per option (see options) | no | P3 C7-concern C9-concern |  |  |  |  |
| 195 | `cmp_qa_vs_devops` | Which of these sounds more interesting to you? — Options: Designing checks that show whether an app does what it should {quality_testing/high} / Making an app's updates and monitoring run automatically {automation_reliability/high} / None of these | per option (see options) | no | P3 C1-concern C7-concern C9-concern |  |  |  |  |
| 196 | `cmp_build_vs_design` | Which of these would you rather do? — Options: Build a working web page from a finished design {ui_frontend/high} / Design how the page should look and flow before it is built {visual_interaction_design/high} / None of these | per option (see options) | no | P3 C7-concern C9-concern |  |  |  |  |
| 197 | `cmp_design_vs_product` | Which of these sounds more interesting to you? — Options: Deciding how an app should look and feel to use {visual_interaction_design/high} / Deciding which problems an app should solve and in what order {product_strategy/high} / None of these | per option (see options) | no | P3 C7-concern C9-concern |  |  |  |  |
| 198 | `cmp_security_vs_testing` | Which of these sounds more interesting to you? — Options: Finding ways a dishonest person could break into an app {security_defense/high} / Checking that an app gives the right results for honest users {quality_testing/high} / None of these | per option (see options) | no | P3 C7-concern C9-concern |  |  |  |  |
| 199 | `cmp_logic_vs_data` | Which of these would you rather work on? — Options: The rules that decide what an app does when someone uses it {server_apis/high} / Moving large amounts of information safely from one place to another {data_pipelines/high} / None of these | per option (see options) | no | P3 C7-concern C9-concern |  |  |  |  |
| 200 | `cmp_device_vs_computer` | Which of these sounds more interesting to you? — Options: Making a physical gadget, like a sensor or a small robot, do something useful {embedded_hardware/high} / Understanding and improving how a computer runs many programs at once {low_level_systems/high} / None of these | per option (see options) | no | P3 C7-concern C9-concern |  |  |  |  |
| 201 | `cmp_learning_vs_data` | Which of these would you rather do? — Options: Teach a computer to make predictions from examples {ml_modeling/high} / Make sure the examples are complete, tidy and delivered on time {data_pipelines/high} / None of these | per option (see options) | no | P3 C1-concern C7-concern C9-concern |  |  |  |  |
| 202 | `cmp_capacity_vs_protection` | Which of these sounds more interesting to you? — Options: Making sure an online service has enough computers to handle its visitors {cloud_infrastructure/high} / Making sure only the right people can get into an online service {security_defense/high} / None of these | per option (see options) | no | P3 C7-concern C9-concern |  |  |  |  |
| 203 | `cmp_app_layer` | Which part of a new app would you most like to work on? — Options: The part people see and click on {ui_frontend/high} / The hidden part that stores information and applies the rules {server_apis/high} / None of these | per option (see options) | no | P3 C7-concern C9-concern |  |  |  |  |
| 204 | `cmp_ai_use_vs_decide` | An app is getting a new AI feature. Which job would you rather have? — Options: Getting the AI tool to work well inside the app {ai_applications/high} / Deciding whether users really need the feature and what it should do {product_strategy/high} / None of these | per option (see options) | no | P3 C7-concern C9-concern |  |  |  |  |
| 214 | `scn_club_app_first` | [Situation] A local sports club wants its own app and asks you to help. — Which part would you most like to start with? There is no right answer. — Options: Drawing what the screens should look like {visual_interaction_design/high} / Deciding which features the club needs most {product_strategy/high} / Creating the rules for members signing up and booking {server_apis/high} / Setting up the online computers the app will run on {cloud_infrastructure/high} | per option (see options) | no | P3 C2-concern C9-concern |  |  |  |  |
| 215 | `scn_robot_team` | [Situation] Your school is building a small robot for a competition. — Which job would you most like? There is no right answer. — Options: Connecting the sensors and motors so the robot can move {embedded_hardware/high} / Making the robot's control program react faster {low_level_systems/high} / Testing the robot in many situations to find what goes wrong {quality_testing/high} / Planning how all the robot's parts should work together {system_design/high} | per option (see options) | no | P3 C9-concern C10-concern |  |  |  |  |
| 218 | `pick_behind_scenes` | Which of these behind-the-scenes jobs would you like to try? Choose up to two, or "None of these". — Options: Writing the rules an app follows when people use it {server_apis/high} / Setting up the online computers an app runs on {cloud_infrastructure/high} / Making repeated tasks run automatically {automation_reliability/high} / Making a computer program run faster {low_level_systems/high} / Planning how a large system fits together {system_design/high} / None of these — (choose up to 2) | per option (see options) | no | P3 C9-concern |  |  |  |  |
| 219 | `pick_ai_and_data` | Which of these would you like to try? Choose up to two, or "None of these". — Options: Adding an AI tool to an app so it can answer questions {ai_applications/high} / Teaching a computer to predict something from examples {ml_modeling/high} / Cleaning and organising a large collection of information {data_pipelines/high} / Adding a new feature to a phone app {mobile_apps/high} / None of these — (choose up to 2) | per option (see options) | no | P3 C9-concern |  |  |  |  |

## Thinking preferences (descriptive notes only; never change a career group) — 46 questions

- `analytical_thinking` **Analytical thinking**: Preference for breaking information or problems into parts to find patterns, causes or explanations.
- `creative_thinking` **Creative thinking**: Preference for generating new ideas, alternatives or original approaches.
- `logical_thinking` **Logical thinking**: Preference for step-by-step reasoning from rules to consistent conclusions.
- `systematic_thinking` **Systematic thinking**: Preference for organising work into ordered, repeatable structures and seeing how parts connect into a whole.
- `attention_to_detail` **Attention to detail**: Preference for precision: noticing small errors, inconsistencies or missing pieces and checking work.
- `user_empathy` **User empathy**: Preference for considering how other people experience a product or situation, and what they need.
- `technical_curiosity` **Technical curiosity**: Desire to understand how technology works inside.
- `collaboration_communication` **Collaboration and communication**: Preference for working with others and explaining ideas so others understand.

| # | ID | Question as shown to the student | Measures | Placed | Developer audit | Rel. | Clar. | Dec. | Rationale / suggested wording |
|---|---|---|---|---|---|---|---|---|---|
| 91 | `thk_analytical_thinking_1` | When something goes wrong, I like to find out what caused it before trying to fix it. — Scale: Not like me at all / Not much like me / Somewhat like me / Quite like me / Very much like me | analytical_thinking (high pole) | yes | P5 — |  |  |  |  |
| 92 | `thk_analytical_thinking_2` | I enjoy comparing pieces of information to spot a pattern that explains what is happening. — Scale: Not like me at all / Not much like me / Somewhat like me / Quite like me / Very much like me | analytical_thinking (high pole) | yes | P5 — |  |  |  |  |
| 93 | `thk_creative_thinking_1` | I like coming up with several different ideas before choosing one. — Scale: Not like me at all / Not much like me / Somewhat like me / Quite like me / Very much like me | creative_thinking (high pole) | yes | P5 — |  |  |  |  |
| 94 | `thk_creative_thinking_2` | I enjoy finding an unusual way to do something that is usually done the same way. — Scale: Not like me at all / Not much like me / Somewhat like me / Quite like me / Very much like me | creative_thinking (high pole) | yes | P5 — |  |  |  |  |
| 95 | `thk_logical_thinking_1` | I like explanations that go step by step, where each step follows from the one before. — Scale: Not like me at all / Not much like me / Somewhat like me / Quite like me / Very much like me | logical_thinking (high pole) | yes | P5 — |  |  |  |  |
| 96 | `thk_logical_thinking_2` | I enjoy working out what must be true when I am given a few clear rules. — Scale: Not like me at all / Not much like me / Somewhat like me / Quite like me / Very much like me | logical_thinking (high pole) | yes | P5 — |  |  |  |  |
| 97 | `thk_systematic_thinking_1` | Before starting a big task, I like to plan the steps in order. — Scale: Not like me at all / Not much like me / Somewhat like me / Quite like me / Very much like me | systematic_thinking (high pole) | yes | P5 — |  |  |  |  |
| 98 | `thk_systematic_thinking_2` | I like turning something I do often into a routine that I can repeat the same way each time. — Scale: Not like me at all / Not much like me / Somewhat like me / Quite like me / Very much like me | systematic_thinking (high pole) | yes | P2 C9-expert |  |  |  |  |
| 99 | `thk_attention_to_detail_1` | I tend to notice small mistakes, like a wrong date or a missing word, that other people miss. — Scale: Not like me at all / Not much like me / Somewhat like me / Quite like me / Very much like me | attention_to_detail (high pole) | yes | P1 C5-defect C6-G12 |  |  |  |  |
| 100 | `thk_attention_to_detail_2` | I like going over my work one more time before I call it finished. — Scale: Not like me at all / Not much like me / Somewhat like me / Quite like me / Very much like me | attention_to_detail (high pole) | yes | P4 C6-G13 |  |  |  |  |
| 101 | `thk_user_empathy_1` | When I use an app or fill in a form, I often think about how confusing it might be for someone else. — Scale: Not like me at all / Not much like me / Somewhat like me / Quite like me / Very much like me | user_empathy (high pole) | yes | P5 — |  |  |  |  |
| 102 | `thk_user_empathy_2` | Before I make something for another person, I like to imagine what they will need from it. — Scale: Not like me at all / Not much like me / Somewhat like me / Quite like me / Very much like me | user_empathy (high pole) | yes | P5 — |  |  |  |  |
| 103 | `thk_technical_curiosity_1` | I often wonder how the apps and devices I use actually work inside. — Scale: Not like me at all / Not much like me / Somewhat like me / Quite like me / Very much like me | technical_curiosity (high pole) | yes | P4 C6-G15 |  |  |  |  |
| 104 | `thk_technical_curiosity_2` | When a gadget or app stops working, I am curious to find out why. — Scale: Not like me at all / Not much like me / Somewhat like me / Quite like me / Very much like me | technical_curiosity (high pole) | yes | P5 — |  |  |  |  |
| 105 | `thk_collaboration_communication_1` | I enjoy explaining an idea so that someone new to it can understand. — Scale: Not like me at all / Not much like me / Somewhat like me / Quite like me / Very much like me | collaboration_communication (high pole) | yes | P4 C6-G14 |  |  |  |  |
| 106 | `thk_collaboration_communication_2` | I like working on a task together with other people. — Scale: Not like me at all / Not much like me / Somewhat like me / Quite like me / Very much like me | collaboration_communication (high pole) | yes | P5 — |  |  |  |  |
| 107 | `thk_analytical_thinking_3` | I like looking at results or numbers to understand why something happened. — Scale: Not like me at all / Not much like me / Somewhat like me / Quite like me / Very much like me | analytical_thinking (high pole) | yes | P5 — |  |  |  |  |
| 108 | `thk_analytical_thinking_4` | When I read a claim, I like checking whether the evidence really supports it. — Scale: Not like me at all / Not much like me / Somewhat like me / Quite like me / Very much like me | analytical_thinking (high pole) | yes | P2 C9-expert |  |  |  |  |
| 109 | `thk_analytical_thinking_5` | I enjoy breaking a big problem into smaller pieces to see which piece causes trouble. — Scale: Not like me at all / Not much like me / Somewhat like me / Quite like me / Very much like me | analytical_thinking (high pole) | yes | P2 C9-expert |  |  |  |  |
| 110 | `thk_creative_thinking_3` | I like imagining things that do not exist yet. — Scale: Not like me at all / Not much like me / Somewhat like me / Quite like me / Very much like me | creative_thinking (high pole) | yes | P5 — |  |  |  |  |
| 111 | `thk_creative_thinking_4` | When a plan fails, I enjoy thinking of a completely different approach. — Scale: Not like me at all / Not much like me / Somewhat like me / Quite like me / Very much like me | creative_thinking (high pole) | yes | P5 — |  |  |  |  |
| 112 | `thk_creative_thinking_5` | I like making things that show my own style or ideas. — Scale: Not like me at all / Not much like me / Somewhat like me / Quite like me / Very much like me | creative_thinking (high pole) | yes | P2 C9-expert |  |  |  |  |
| 113 | `thk_logical_thinking_3` | I enjoy puzzles where every clue has to fit with every other clue. — Scale: Not like me at all / Not much like me / Somewhat like me / Quite like me / Very much like me | logical_thinking (high pole) | yes | P5 — |  |  |  |  |
| 114 | `thk_logical_thinking_4` | I like spotting when an argument jumps to a conclusion that was never shown. — Scale: Not like me at all / Not much like me / Somewhat like me / Quite like me / Very much like me | logical_thinking (high pole) | yes | P3 C4-concern |  |  |  |  |
| 115 | `thk_logical_thinking_5` | I prefer decisions that follow clear rules that everyone can check. — Scale: Not like me at all / Not much like me / Somewhat like me / Quite like me / Very much like me | logical_thinking (high pole) | yes | P2 C9-expert |  |  |  |  |
| 116 | `thk_systematic_thinking_3` | I like keeping my files, notes or belongings organised so I can find them quickly. — Scale: Not like me at all / Not much like me / Somewhat like me / Quite like me / Very much like me | systematic_thinking (high pole) | yes | P2 C9-expert |  |  |  |  |
| 117 | `thk_systematic_thinking_4` | I like to see how all the steps of a process connect before changing one of them. — Scale: Not like me at all / Not much like me / Somewhat like me / Quite like me / Very much like me | systematic_thinking (high pole) | yes | P5 — |  |  |  |  |
| 118 | `thk_systematic_thinking_5` | I enjoy creating checklists that I or others can follow. — Scale: Not like me at all / Not much like me / Somewhat like me / Quite like me / Very much like me | systematic_thinking (high pole) | yes | P5 — |  |  |  |  |
| 119 | `thk_attention_to_detail_3` | I like checking that numbers or names are exactly right before sharing them. — Scale: Not like me at all / Not much like me / Somewhat like me / Quite like me / Very much like me | attention_to_detail (high pole) | yes | P5 — |  |  |  |  |
| 120 | `thk_attention_to_detail_4` | Small inconsistencies, like two spellings of the same name, catch my eye. — Scale: Not like me at all / Not much like me / Somewhat like me / Quite like me / Very much like me | attention_to_detail (high pole) | yes | P3 C2-concern C4-concern C6-G12 |  |  |  |  |
| 121 | `thk_attention_to_detail_5` | I enjoy proofreading something until I am sure it is correct. — Scale: Not like me at all / Not much like me / Somewhat like me / Quite like me / Very much like me | attention_to_detail (high pole) | yes | P4 C6-G13 |  |  |  |  |
| 122 | `thk_user_empathy_3` | I notice when someone around me is struggling to use a device or a website. — Scale: Not like me at all / Not much like me / Somewhat like me / Quite like me / Very much like me | user_empathy (high pole) | yes | P5 — |  |  |  |  |
| 123 | `thk_user_empathy_4` | I like asking people how something feels to use rather than guessing. — Scale: Not like me at all / Not much like me / Somewhat like me / Quite like me / Very much like me | user_empathy (high pole) | yes | P3 C7-concern |  |  |  |  |
| 124 | `thk_user_empathy_5` | I think about how something I make would work for someone very different from me. — Scale: Not like me at all / Not much like me / Somewhat like me / Quite like me / Very much like me | user_empathy (high pole) | yes | P3 C5-concern |  |  |  |  |
| 125 | `thk_technical_curiosity_3` | I enjoy reading or watching explanations of how technology works. — Scale: Not like me at all / Not much like me / Somewhat like me / Quite like me / Very much like me | technical_curiosity (high pole) | yes | P4 C6-G15 |  |  |  |  |
| 126 | `thk_technical_curiosity_4` | When I hear about a new kind of technology, I want to try it out myself. — Scale: Not like me at all / Not much like me / Somewhat like me / Quite like me / Very much like me | technical_curiosity (high pole) | yes | P5 — |  |  |  |  |
| 127 | `thk_technical_curiosity_5` | I like taking things apart, on screen or in real life, to see how they are put together. — Scale: Not like me at all / Not much like me / Somewhat like me / Quite like me / Very much like me | technical_curiosity (high pole) | yes | P5 — |  |  |  |  |
| 128 | `thk_collaboration_communication_3` | I like sharing my ideas in a group and hearing what others think of them. — Scale: Not like me at all / Not much like me / Somewhat like me / Quite like me / Very much like me | collaboration_communication (high pole) | yes | P1 C1-defect |  |  |  |  |
| 129 | `thk_collaboration_communication_4` | I enjoy writing or presenting so that other people can follow my thinking. — Scale: Not like me at all / Not much like me / Somewhat like me / Quite like me / Very much like me | collaboration_communication (high pole) | yes | P3 C1-concern C6-G14 |  |  |  |  |
| 130 | `thk_collaboration_communication_5` | I like working with people whose skills are different from mine. — Scale: Not like me at all / Not much like me / Somewhat like me / Quite like me / Very much like me | collaboration_communication (high pole) | yes | P3 C5-concern |  |  |  |  |
| 191 | `scn_timetable_problem` | [Situation] The day before a school event, the shared online timetable suddenly shows the wrong times. — What would you most want to do first? There is no right answer. — Options: Find out what changed to cause the problem {analytical_thinking/high} / Ask the people using the timetable what they need to know right now {user_empathy/high} / Make a step-by-step plan for fixing it and checking it {systematic_thinking/high} / Think of a quick new way to share the right times {creative_thinking/high} | per option (see options) | no | P3 C10-concern |  |  |  |  |
| 205 | `scn_slow_app` | [Situation] A homework-sharing app that your class uses has become very slow. — What would you most want to do first? There is no right answer. — Options: Look at when it is slow and find out what is causing it {analytical_thinking/high} / Go through each step of using the app, one by one, in order {systematic_thinking/high} / Ask classmates which parts of the app matter most to them {user_empathy/high} / Imagine a different way the app could work that avoids the problem {creative_thinking/high} | per option (see options) | no | P2 C9-expert C10-concern |  |  |  |  |
| 206 | `scn_group_disagree` | [Situation] Your project group cannot agree on how to present your work. — What would you most likely do? There is no right answer. — Options: Help everyone say what they want and find a plan the group accepts {collaboration_communication/high} / List the facts and work out which option follows from them {logical_thinking/high} / Think about which option the audience would find easiest to follow {user_empathy/high} / Suggest a new option that combines the best ideas {creative_thinking/high} | per option (see options) | no | P5 — |  |  |  |  |
| 207 | `scn_new_gadget` | [Situation] You have just been given a gadget you have never seen before. — What would you most likely do first? There is no right answer. — Options: Try to find out how it works inside {technical_curiosity/high} / Read the instructions carefully so nothing is missed {attention_to_detail/high} / Set it up step by step in a sensible order {systematic_thinking/high} / Show it to a friend and work it out together {collaboration_communication/high} | per option (see options) | no | P5 — |  |  |  |  |
| 208 | `scn_poster_check` | [Situation] You are helping finish a poster for a school event that will be printed tomorrow. — Which part would you most like to do? There is no right answer. — Options: Check every date, time and name for mistakes {attention_to_detail/high} / Come up with an eye-catching idea for the design {creative_thinking/high} / Look at last year's posters to see which ones worked best {analytical_thinking/high} | per option (see options) | no | P3 C10-concern |  |  |  |  |
| 220 | `pick_thinking_ways` | Which of these describe how you like to tackle a problem? Choose up to three, or "None of these". — Options: Finding the cause {analytical_thinking/high} / Coming up with new ideas {creative_thinking/high} / Reasoning step by step {logical_thinking/high} / Making an ordered plan {systematic_thinking/high} / Checking the details {attention_to_detail/high} / Thinking about the people affected {user_empathy/high} / Finding out how things work {technical_curiosity/high} / Talking it through with others {collaboration_communication/high} / None of these — (choose up to 3) | per option (see options) | no | P5 — |  |  |  |  |

## Work-style preferences (descriptive notes only; never change a career group) — 42 questions

- `output_visibility` **Visibility of your work**: low pole "Behind the scenes" ↔ high pole "Visible, user-facing results"
- `work_rhythm` **Rhythm of the work**: low pole "Planned and steady" ↔ high pole "Reactive, responding to surprises"
- `problem_shape` **Shape of the problems**: low pole "Well-defined tasks" ↔ high pole "Open-ended exploration"
- `scope` **Breadth of the work**: low pole "Deep in one area" ↔ high pole "Broad across many parts"
- `role_focus` **Building or coordinating**: low pole "Hands-on building" ↔ high pole "Coordinating and deciding"
- `feedback_horizon` **When you see results**: low pole "Immediate, visible feedback" ↔ high pole "Long-term outcomes"

| # | ID | Question as shown to the student | Measures | Placed | Developer audit | Rel. | Clar. | Dec. | Rationale / suggested wording |
|---|---|---|---|---|---|---|---|---|---|
| 131 | `wrk_output_visibility_high` | I would like work where people can directly see and use what I made. — Scale: Not like me at all / Not much like me / Somewhat like me / Quite like me / Very much like me | output_visibility (high pole) | yes | P5 — |  |  |  |  |
| 132 | `wrk_output_visibility_low` | I would be happy working on hidden parts that make things run, even if nobody sees them. — Scale: Not like me at all / Not much like me / Somewhat like me / Quite like me / Very much like me | output_visibility (low pole) | yes | P3 C8-concern |  |  |  |  |
| 133 | `wrk_work_rhythm_high` | I would enjoy days where I respond quickly to surprises and urgent problems. — Scale: Not like me at all / Not much like me / Somewhat like me / Quite like me / Very much like me | work_rhythm (high pole) | yes | P4 C6-G21 |  |  |  |  |
| 134 | `wrk_work_rhythm_low` | I would prefer days that follow a plan, where I know what I will work on. — Scale: Not like me at all / Not much like me / Somewhat like me / Quite like me / Very much like me | work_rhythm (low pole) | yes | P4 C6-G22 |  |  |  |  |
| 135 | `wrk_problem_shape_high` | I would enjoy problems where nobody knows the answer yet and I have to explore. — Scale: Not like me at all / Not much like me / Somewhat like me / Quite like me / Very much like me | problem_shape (high pole) | yes | P5 — |  |  |  |  |
| 136 | `wrk_problem_shape_low` | I would prefer tasks with a clear goal and a clear way to know when they are done. — Scale: Not like me at all / Not much like me / Somewhat like me / Quite like me / Very much like me | problem_shape (low pole) | yes | P3 C1-concern C6-G18 |  |  |  |  |
| 137 | `wrk_scope_high` | I would like to work on many different parts of a project rather than just one. — Scale: Not like me at all / Not much like me / Somewhat like me / Quite like me / Very much like me | scope (high pole) | yes | P3 C7-concern |  |  |  |  |
| 138 | `wrk_scope_low` | I would like to become the go-to person for one specific area by going deep into it. — Scale: Not like me at all / Not much like me / Somewhat like me / Quite like me / Very much like me | scope (low pole) | yes | P4 C6-G20 |  |  |  |  |
| 139 | `wrk_role_focus_high` | I would like to spend much of my time helping a group decide what to do and who does what. — Scale: Not like me at all / Not much like me / Somewhat like me / Quite like me / Very much like me | role_focus (high pole) | yes | P5 — |  |  |  |  |
| 140 | `wrk_role_focus_low` | I would like to spend most of my time making things myself rather than organising others. — Scale: Not like me at all / Not much like me / Somewhat like me / Quite like me / Very much like me | role_focus (low pole) | yes | P3 C7-concern C6-G19 |  |  |  |  |
| 141 | `wrk_feedback_horizon_high` | I would be happy working on something for months before finding out whether it worked. — Scale: Not like me at all / Not much like me / Somewhat like me / Quite like me / Very much like me | feedback_horizon (high pole) | yes | P3 C8-concern C6-G16 |  |  |  |  |
| 142 | `wrk_feedback_horizon_low` | I like seeing the result of my work straight away, within minutes or hours. — Scale: Not like me at all / Not much like me / Somewhat like me / Quite like me / Very much like me | feedback_horizon (low pole) | yes | P4 C6-G17 |  |  |  |  |
| 143 | `wrk_output_visibility_high_2` | I would enjoy seeing people react to something I built. — Scale: Not like me at all / Not much like me / Somewhat like me / Quite like me / Very much like me | output_visibility (high pole) | yes | P5 — |  |  |  |  |
| 144 | `wrk_output_visibility_high_3` | I would like to be able to show friends or family the things I work on. — Scale: Not like me at all / Not much like me / Somewhat like me / Quite like me / Very much like me | output_visibility (high pole) | yes | P5 — |  |  |  |  |
| 145 | `wrk_output_visibility_low_2` | I would enjoy improving the inner workings of a system more than its appearance. — Scale: Not like me at all / Not much like me / Somewhat like me / Quite like me / Very much like me | output_visibility (low pole) | yes | P3 C7-concern |  |  |  |  |
| 146 | `wrk_output_visibility_low_3` | I would rather solve a tricky hidden problem than make something that looks impressive. — Scale: Not like me at all / Not much like me / Somewhat like me / Quite like me / Very much like me | output_visibility (low pole) | yes | P1 C7-defect |  |  |  |  |
| 147 | `wrk_work_rhythm_high_2` | I would enjoy a job where each day brings something unexpected. — Scale: Not like me at all / Not much like me / Somewhat like me / Quite like me / Very much like me | work_rhythm (high pole) | yes | P5 — |  |  |  |  |
| 148 | `wrk_work_rhythm_high_3` | I would like being the person who is called when something urgent breaks. — Scale: Not like me at all / Not much like me / Somewhat like me / Quite like me / Very much like me | work_rhythm (high pole) | yes | P4 C6-G21 |  |  |  |  |
| 149 | `wrk_work_rhythm_low_2` | I would like to plan my week and then follow that plan. — Scale: Not like me at all / Not much like me / Somewhat like me / Quite like me / Very much like me | work_rhythm (low pole) | yes | P4 C6-G22 |  |  |  |  |
| 150 | `wrk_work_rhythm_low_3` | I work best when I can focus on one task for a long time without interruptions. — Scale: Not like me at all / Not much like me / Somewhat like me / Quite like me / Very much like me | work_rhythm (low pole) | yes | P2 C8-expert |  |  |  |  |
| 151 | `wrk_problem_shape_high_2` | I would enjoy working on questions that might have more than one good answer. — Scale: Not like me at all / Not much like me / Somewhat like me / Quite like me / Very much like me | problem_shape (high pole) | yes | P5 — |  |  |  |  |
| 152 | `wrk_problem_shape_high_3` | I like starting a project before every detail is known. — Scale: Not like me at all / Not much like me / Somewhat like me / Quite like me / Very much like me | problem_shape (high pole) | yes | P5 — |  |  |  |  |
| 153 | `wrk_problem_shape_low_2` | I like knowing exactly what is expected of me before I start. — Scale: Not like me at all / Not much like me / Somewhat like me / Quite like me / Very much like me | problem_shape (low pole) | yes | P4 C6-G18 |  |  |  |  |
| 154 | `wrk_problem_shape_low_3` | I would enjoy improving something that already exists more than inventing something new. — Scale: Not like me at all / Not much like me / Somewhat like me / Quite like me / Very much like me | problem_shape (low pole) | yes | P2 C7-concern C8-expert |  |  |  |  |
| 155 | `wrk_scope_high_2` | I would enjoy learning a little about many different tools rather than mastering one. — Scale: Not like me at all / Not much like me / Somewhat like me / Quite like me / Very much like me | scope (high pole) | yes | P3 C7-concern |  |  |  |  |
| 156 | `wrk_scope_high_3` | I would like a role where I help with whatever part of a project needs me most. — Scale: Not like me at all / Not much like me / Somewhat like me / Quite like me / Very much like me | scope (high pole) | yes | P3 C5-concern |  |  |  |  |
| 157 | `wrk_scope_low_2` | I would rather master one tool completely than know a little about many. — Scale: Not like me at all / Not much like me / Somewhat like me / Quite like me / Very much like me | scope (low pole) | yes | P3 C7-concern |  |  |  |  |
| 158 | `wrk_scope_low_3` | I like to keep working on the same kind of problem until I know it inside out. — Scale: Not like me at all / Not much like me / Somewhat like me / Quite like me / Very much like me | scope (low pole) | yes | P4 C6-G20 |  |  |  |  |
| 159 | `wrk_role_focus_high_2` | I would enjoy making the final decision when a team has to choose between options. — Scale: Not like me at all / Not much like me / Somewhat like me / Quite like me / Very much like me | role_focus (high pole) | yes | P5 — |  |  |  |  |
| 160 | `wrk_role_focus_high_3` | I would like to spend time talking with different people to keep a project moving. — Scale: Not like me at all / Not much like me / Somewhat like me / Quite like me / Very much like me | role_focus (high pole) | yes | P5 — |  |  |  |  |
| 161 | `wrk_role_focus_low_2` | I feel most satisfied when I have built something myself. — Scale: Not like me at all / Not much like me / Somewhat like me / Quite like me / Very much like me | role_focus (low pole) | yes | P5 — |  |  |  |  |
| 162 | `wrk_role_focus_low_3` | I would like a job where most of my day is spent creating things rather than in meetings. — Scale: Not like me at all / Not much like me / Somewhat like me / Quite like me / Very much like me | role_focus (low pole) | yes | P3 C7-concern C6-G19 |  |  |  |  |
| 163 | `wrk_feedback_horizon_high_2` | I would enjoy working towards a big goal that will take a year or more to reach. — Scale: Not like me at all / Not much like me / Somewhat like me / Quite like me / Very much like me | feedback_horizon (high pole) | yes | P4 C6-G16 |  |  |  |  |
| 164 | `wrk_feedback_horizon_high_3` | I would be patient with a project whose results only show up much later. — Scale: Not like me at all / Not much like me / Somewhat like me / Quite like me / Very much like me | feedback_horizon (high pole) | yes | P3 C5-concern C6-G16 |  |  |  |  |
| 165 | `wrk_feedback_horizon_low_2` | I like getting quick feedback so I know straight away whether I am on the right track. — Scale: Not like me at all / Not much like me / Somewhat like me / Quite like me / Very much like me | feedback_horizon (low pole) | yes | P4 C6-G17 |  |  |  |  |
| 166 | `wrk_feedback_horizon_low_3` | I would enjoy tasks that I can finish and check within a single day. — Scale: Not like me at all / Not much like me / Somewhat like me / Quite like me / Very much like me | feedback_horizon (low pole) | yes | P5 — |  |  |  |  |
| 192 | `scn_project_role` | [Situation] Your team is making a website for a local club, and everyone can choose their job. — Which job would you pick? There is no right answer. — Options: Work a little on every part, so all the pieces fit together {scope/high} / Take one part and make it really excellent {scope/low} | per option (see options) | no | P5 — |  |  |  |  |
| 209 | `scn_launch_day` | [Situation] A club's new website goes live tomorrow, and you can choose your role for the day. — Which role would you choose? There is no right answer. — Options: Stay ready to fix any surprise problem the moment it appears {work_rhythm/high} / Work through a prepared checklist at a steady pace {work_rhythm/low} | per option (see options) | no | P5 — |  |  |  |  |
| 210 | `scn_visible_or_hidden` | [Situation] Your team is building an app for booking sports courts. — Which task would you pick? There is no right answer. — Options: Make the booking screen that every user sees {output_visibility/high} / Make sure every booking is saved correctly behind the scenes {output_visibility/low} | per option (see options) | no | P5 — |  |  |  |  |
| 211 | `scn_open_or_clear` | [Situation] A teacher offers you two possible projects. — Which project would you choose? There is no right answer. — Options: Explore an open question where nobody knows what you will find {problem_shape/high} / Complete a project with a clear goal and a clear finish line {problem_shape/low} | per option (see options) | no | P3 C10-concern |  |  |  |  |
| 212 | `scn_team_role` | [Situation] Your group is making a short video for a competition. — Which job would you take? There is no right answer. — Options: Organise the group, decide who does what and keep everyone on track {role_focus/high} / Film and edit the video yourself {role_focus/low} | per option (see options) | no | P1 C7-defect |  |  |  |  |
| 213 | `scn_long_or_quick` | [Situation] You can join one of two volunteer projects. — Which would you join? There is no right answer. — Options: A project that takes a whole year before you know whether it worked {feedback_horizon/high} / A series of small projects where you see the result each week {feedback_horizon/low} | per option (see options) | no | P5 — |  |  |  |  |

## Learning willingness (reported separately; never used for career fit) — 8 questions

- `learning_willingness` **Learning willingness**: Willingness to keep learning unfamiliar material and to persist when learning becomes difficult. Reported only; never used for career fit.

| # | ID | Question as shown to the student | Measures | Placed | Developer audit | Rel. | Clar. | Dec. | Rationale / suggested wording |
|---|---|---|---|---|---|---|---|---|---|
| 167 | `lrn_rating_1` | When something new is hard to understand, I keep trying different ways to learn it. — Scale: Not like me at all / Not much like me / Somewhat like me / Quite like me / Very much like me | learning_willingness (high pole) | yes | P3 C5-concern |  |  |  |  |
| 168 | `lrn_rating_2` | I see mistakes as a normal part of learning something new. — Scale: Not like me at all / Not much like me / Somewhat like me / Quite like me / Very much like me | learning_willingness (high pole) | yes | P3 C5-concern |  |  |  |  |
| 169 | `lrn_rating_3` | I enjoy learning skills that are completely new to me. — Scale: Not like me at all / Not much like me / Somewhat like me / Quite like me / Very much like me | learning_willingness (high pole) | yes | P3 C5-concern |  |  |  |  |
| 170 | `lrn_rating_4` | When I get something wrong while learning, I try to understand why. — Scale: Not like me at all / Not much like me / Somewhat like me / Quite like me / Very much like me | learning_willingness (high pole) | yes | P3 C5-concern |  |  |  |  |
| 171 | `lrn_rating_5` | I am willing to keep practising something until it becomes easier. — Scale: Not like me at all / Not much like me / Somewhat like me / Quite like me / Very much like me | learning_willingness (high pole) | yes | P3 C5-concern |  |  |  |  |
| 193 | `scn_learning_stuck` | [Situation] You are following an online video to learn something new, and halfway through you get stuck. — What would you most likely do? There is no right answer. — Options: Look for another explanation or ask someone, then try again {learning_willingness/high} / Take a break and come back to it another day {learning_willingness/high} / Move on to learning something else instead {learning_willingness/low} | per option (see options) | no | P2 C5-concern C9-expert |  |  |  |  |
| 216 | `scn_learning_new_tool` | [Situation] You start learning a new computer tool, and the first lesson is harder than you expected. — What would you most likely do? There is no right answer. — Options: Keep practising a little each day until it feels easier {learning_willingness/high} / Ask a friend or teacher to explain the hard part {learning_willingness/high} / Stop and choose a different tool to learn {learning_willingness/low} | per option (see options) | no | P3 C5-concern |  |  |  |  |
| 217 | `scn_learning_feedback` | [Situation] You hand in a practice task and it comes back with many corrections. — What would you most likely do? There is no right answer. — Options: Go through the corrections and try the task again {learning_willingness/high} / Put it aside and try again another day {learning_willingness/high} / Leave the task and move on to something else {learning_willingness/low} | per option (see options) | no | P2 C5-concern C9-expert |  |  |  |  |

## Experience (information only; never used for career fit) — 15 questions

| # | ID | Question as shown to the student | Measures | Placed | Developer audit | Rel. | Clar. | Dec. | Rationale / suggested wording |
|---|---|---|---|---|---|---|---|---|---|
| 172 | `exp_ui_frontend` | Have you ever made or changed a web page, for example in a class, a tutorial or just for fun? — Options: Not tried yet / Tried once / Tried a few times / Do it regularly | ui_frontend (experience) | yes | P3 C7-concern |  |  |  |  |
| 173 | `exp_visual_interaction_design` | Have you ever designed a poster, a slide layout or an app screen for other people to use? — Options: Not tried yet / Tried once / Tried a few times / Do it regularly | visual_interaction_design (experience) | yes | P3 C7-concern |  |  |  |  |
| 174 | `exp_data_pipelines` | Have you ever organised information in a spreadsheet, for example sorting or tidying a list? — Options: Not tried yet / Tried once / Tried a few times / Do it regularly | data_pipelines (experience) | yes | P2 C7-concern C9-expert |  |  |  |  |
| 175 | `exp_embedded_hardware` | Have you ever built a simple electronics or robotics project, such as a kit? — Options: Not tried yet / Tried once / Tried a few times / Do it regularly | embedded_hardware (experience) | yes | P3 C7-concern |  |  |  |  |
| 176 | `exp_product_strategy` | Have you ever planned a group project or event and decided what should be done first? — Options: Not tried yet / Tried once / Tried a few times / Do it regularly | product_strategy (experience) | yes | P2 C7-concern C9-expert |  |  |  |  |
| 177 | `exp_mobile_apps` | Have you ever tried a tool for making your own phone app, for example in a class or a tutorial? — Options: Not tried yet / Tried once / Tried a few times / Do it regularly | mobile_apps (experience) | yes | P3 C7-concern |  |  |  |  |
| 178 | `exp_server_apis` | Have you ever set up an online form or survey that collects answers from other people? — Options: Not tried yet / Tried once / Tried a few times / Do it regularly | server_apis (experience) | yes | P2 C7-concern C9-expert |  |  |  |  |
| 179 | `exp_ml_modeling` | Have you ever tried a beginner activity where a computer learns from examples, such as sorting pictures? — Options: Not tried yet / Tried once / Tried a few times / Do it regularly | ml_modeling (experience) | yes | P3 C7-concern |  |  |  |  |
| 180 | `exp_ai_applications` | Have you ever used an AI chat or image tool to help with a project? — Options: Not tried yet / Tried once / Tried a few times / Do it regularly | ai_applications (experience) | yes | P1 C7-concern C9-defect |  |  |  |  |
| 181 | `exp_cloud_infrastructure` | Have you ever shared files with other people using an online storage service? — Options: Not tried yet / Tried once / Tried a few times / Do it regularly | cloud_infrastructure (experience) | yes | P1 C7-concern C9-defect |  |  |  |  |
| 182 | `exp_automation_reliability` | Have you ever set something up to happen automatically, such as a scheduled reminder? — Options: Not tried yet / Tried once / Tried a few times / Do it regularly | automation_reliability (experience) | yes | P2 C7-concern C9-expert |  |  |  |  |
| 183 | `exp_security_defense` | Have you ever changed the security settings of an account, such as turning on two-step sign-in? — Options: Not tried yet / Tried once / Tried a few times / Do it regularly | security_defense (experience) | yes | P2 C7-concern C9-expert |  |  |  |  |
| 184 | `exp_quality_testing` | Have you ever reported a problem you found in an app or a game? — Options: Not tried yet / Tried once / Tried a few times / Do it regularly | quality_testing (experience) | yes | P3 C7-concern |  |  |  |  |
| 185 | `exp_low_level_systems` | Have you ever looked at your computer's task manager or settings to see what is running? — Options: Not tried yet / Tried once / Tried a few times / Do it regularly | low_level_systems (experience) | yes | P2 C3-concern C7-concern C9-expert |  |  |  |  |
| 186 | `exp_system_design` | Have you ever drawn a diagram showing how the parts of something connect, such as the steps of a process? — Options: Not tried yet / Tried once / Tried a few times / Do it regularly | system_design (experience) | yes | P2 C7-concern C9-expert |  |  |  |  |

## Appendix: developer-audit notes for flagged questions

These explain the codes above. They are a development-team reading, offered as prompts, not conclusions.

- `int_visual_interaction_design_1` (P1)
  - C1 (defect): Joins visual layout ("how the screens should look") with navigation flow ("the order people move through them"). Both are in the same domain, so the effect on domain evidence is small, but the answer is uninterpretable for either part.
- `int_mobile_apps_1` (P4)
  - C6: possible near-duplicate group G07 (int_mobile_apps_1, int_mobile_apps_3)
- `int_server_apis_1` (P4)
  - C6: possible near-duplicate group G11 (int_server_apis_1, int_server_apis_3)
- `int_data_pipelines_1` (P1)
  - C1 (defect): Joins collecting data from many places with cleaning it. Separable steps; same domain; minor.
  - C6: possible near-duplicate group G04 (int_data_pipelines_1, int_data_pipelines_3)
- `int_ml_modeling_1` (P4)
  - C6: possible near-duplicate group G06 (int_ml_modeling_1, int_ml_modeling_6)
- `int_ml_modeling_2` (P1)
  - C1 (defect): Joins evaluating accuracy with improving the model. A student may enjoy measuring but not tuning, or the reverse.
- `int_ai_applications_1` (P4)
  - C6: possible near-duplicate group G01 (int_ai_applications_1, int_ai_applications_3)
- `int_cloud_infrastructure_2` (P4)
  - C6: possible near-duplicate group G03 (int_cloud_infrastructure_2, int_cloud_infrastructure_6)
- `int_automation_reliability_2` (P1)
  - C1 (defect): Joins quiet monitoring ("keeping watch") with urgent repair ("getting it working again"). These are different activities and different work rhythms.
  - C6: possible near-duplicate group G02 (int_automation_reliability_2, int_automation_reliability_4)
- `int_security_defense_1` (P4)
  - C6: possible near-duplicate group G10 (int_security_defense_1, int_security_defense_3)
- `int_quality_testing_2` (P4)
  - C6: possible near-duplicate group G09 (int_quality_testing_2, int_quality_testing_6)
- `int_embedded_hardware_1` (P4)
  - C6: possible near-duplicate group G05 (int_embedded_hardware_1, int_embedded_hardware_3)
- `int_low_level_systems_1` (P2)
  - C9 (expert): Phrased as finding out / learning how a computer works, which overlaps the technical-curiosity thinking construct (thk_technical_curiosity_*) rather than describing a systems-programming activity.
- `int_system_design_2` (P1)
  - C3 (defect): "Trade-offs" is an unexplained term that many beginners will not know in this sense.
- `int_product_strategy_1` (P1)
  - C1 (defect): Asks about deciding a priority AND explaining it. A student can enjoy one but not the other (deciding vs. presenting).
  - C6: possible near-duplicate group G08 (int_product_strategy_1, int_product_strategy_4)
- `int_visual_interaction_design_5` (P3)
  - C3 (concern): "Paper mock-ups" is design vocabulary; "rough paper drawings" would be plainer.
- `int_visual_interaction_design_6` (P2)
  - C9 (expert): Both describe talking to users to learn their needs. Expert needed on whether user research belongs to UI/UX, Product, or both.
- `int_mobile_apps_3` (P4)
  - C6: possible near-duplicate group G07 (int_mobile_apps_1, int_mobile_apps_3)
- `int_server_apis_3` (P4)
  - C6: possible near-duplicate group G11 (int_server_apis_1, int_server_apis_3)
- `int_data_pipelines_3` (P4)
  - C6: possible near-duplicate group G04 (int_data_pipelines_1, int_data_pipelines_3)
- `int_ml_modeling_3` (P3)
  - C2 (concern): "So that it learns fairly" is open to several readings (balanced data, ethical fairness, a fair test). Beginners may not know what is meant.
- `int_ml_modeling_6` (P4)
  - C6: possible near-duplicate group G06 (int_ml_modeling_1, int_ml_modeling_6)
- `int_ai_applications_3` (P4)
  - C6: possible near-duplicate group G01 (int_ai_applications_1, int_ai_applications_3)
- `int_ai_applications_4` (P2)
  - C9 (expert): Checking AI answers for accuracy is close to quality testing; confirm it is AI-application interest.
- `int_cloud_infrastructure_6` (P4)
  - C6: possible near-duplicate group G03 (int_cloud_infrastructure_2, int_cloud_infrastructure_6)
- `int_automation_reliability_3` (P2)
  - C9 (expert): Both describe checking that an app still works after a change (manual vs. automatic). They sit in the designated QA / DevOps contrast and may blur it.
- `int_automation_reliability_4` (P4)
  - C6: possible near-duplicate group G02 (int_automation_reliability_2, int_automation_reliability_4)
- `int_automation_reliability_5` (P3)
  - C2 (concern): "Prepare a new workspace" can be read as a physical desk or a folder rather than a computing environment.
- `int_security_defense_3` (P3)
  - C4 (concern): "Trickster" is an uncommon word, harder for students reading in a second language.
  - C6: possible near-duplicate group G10 (int_security_defense_1, int_security_defense_3)
- `int_security_defense_4` (P2)
  - C9 (expert): Teaching people to spot phishing measures interest in teaching as much as in security.
- `int_security_defense_5` (P1)
  - C1 (defect): Joins auditing access ("checking who is allowed") with fixing ("closing any gaps"). Same domain; minor.
- `int_quality_testing_3` (P2)
  - C9 (expert): Both describe checking that an app still works after a change (manual vs. automatic). They sit in the designated QA / DevOps contrast and may blur it.
- `int_quality_testing_5` (P2)
  - C9 (expert): Defining what "working correctly" means before building is close to requirements work (Product).
- `int_quality_testing_6` (P4)
  - C6: possible near-duplicate group G09 (int_quality_testing_2, int_quality_testing_6)
- `int_embedded_hardware_3` (P3)
  - C1 (concern): Reading sensor values and using them in a program are linked steps of one activity; probably acceptable, listed for reviewer confirmation.
  - C6: possible near-duplicate group G05 (int_embedded_hardware_1, int_embedded_hardware_3)
- `int_low_level_systems_3` (P2)
  - C9 (expert): Phrased as finding out / learning how a computer works, which overlaps the technical-curiosity thinking construct (thk_technical_curiosity_*) rather than describing a systems-programming activity.
- `int_low_level_systems_5` (P2)
  - C2 (concern): "A tool that other programmers use to create their own programs" could describe almost any developer tool (an editor, a website builder), not specifically systems work.
  - C9 (expert): Building tools for programmers may fit several careers; confirm the domain.
- `int_system_design_5` (P2)
  - C9 (expert): Explaining a design to a team measures communication as much as system-design interest.
- `int_product_strategy_3` (P2)
  - C9 (expert): Both describe talking to users to learn their needs. Expert needed on whether user research belongs to UI/UX, Product, or both.
- `int_product_strategy_4` (P4)
  - C6: possible near-duplicate group G08 (int_product_strategy_1, int_product_strategy_4)
- `thk_systematic_thinking_2` (P2)
  - C9 (expert): Turning tasks into routines overlaps the work-rhythm facet (planned days) and automation interest.
- `thk_attention_to_detail_1` (P1)
  - C5 (defect): Asks students to rate an ability relative to others ("mistakes ... that other people miss"), not a preference. Invites self-flattery and departs from the preference-only design.
  - C6: possible near-duplicate group G12 (thk_attention_to_detail_1, thk_attention_to_detail_4)
- `thk_attention_to_detail_2` (P4)
  - C6: possible near-duplicate group G13 (thk_attention_to_detail_2, thk_attention_to_detail_5)
- `thk_technical_curiosity_1` (P4)
  - C6: possible near-duplicate group G15 (thk_technical_curiosity_1, thk_technical_curiosity_3)
- `thk_collaboration_communication_1` (P4)
  - C6: possible near-duplicate group G14 (thk_collaboration_communication_1, thk_collaboration_communication_4)
- `thk_analytical_thinking_4` (P2)
  - C9 (expert): Checking whether evidence supports a claim could equally be logical thinking.
- `thk_analytical_thinking_5` (P2)
  - C9 (expert): Breaking a problem into pieces could equally be systematic thinking.
- `thk_creative_thinking_5` (P2)
  - C9 (expert): "Things that show my own style" leans to artistic self-expression; confirm it reflects creative problem-solving.
- `thk_logical_thinking_4` (P3)
  - C4 (concern): "An argument jumps to a conclusion that was never shown" is abstract and idiomatic.
- `thk_logical_thinking_5` (P2)
  - C9 (expert): Preferring rule-based decisions overlaps the clear-problem pole of the problem-shape facet.
- `thk_systematic_thinking_3` (P2)
  - C9 (expert): Keeping files or belongings tidy is personal organisation; confirm it reflects systematic thinking.
- `thk_attention_to_detail_4` (P3)
  - C2 (concern): Statement with no verb of preference ("catch my eye"); fine as a tendency, but "inconsistencies" may be unfamiliar (see C4).
  - C4 (concern): "Inconsistencies" is a long, abstract word for the intended reading level.
  - C6: possible near-duplicate group G12 (thk_attention_to_detail_1, thk_attention_to_detail_4)
- `thk_attention_to_detail_5` (P4)
  - C6: possible near-duplicate group G13 (thk_attention_to_detail_2, thk_attention_to_detail_5)
- `thk_user_empathy_4` (P3)
  - C7 (concern): A comparison ("rather than", "more than") rated on a one-sided "like me" scale. A middle answer is ambiguous: like both, like neither, or no preference.
- `thk_user_empathy_5` (P3)
  - C5 (concern): Inclusive, socially valued statements; agreement may be inflated.
- `thk_technical_curiosity_3` (P4)
  - C6: possible near-duplicate group G15 (thk_technical_curiosity_1, thk_technical_curiosity_3)
- `thk_collaboration_communication_3` (P1)
  - C1 (defect): Joins speaking ("sharing my ideas in a group") with listening ("hearing what others think"). A student may like one and not the other.
- `thk_collaboration_communication_4` (P3)
  - C1 (concern): "Writing or presenting": a student who likes writing but dislikes presenting has no clear answer.
  - C6: possible near-duplicate group G14 (thk_collaboration_communication_1, thk_collaboration_communication_4)
- `thk_collaboration_communication_5` (P3)
  - C5 (concern): Inclusive, socially valued statements; agreement may be inflated.
- `wrk_output_visibility_low` (P3)
  - C8 (concern): Phrased as tolerance ("would be happy ... even if"), not preference. A student who prefers the other pole can still agree, which weakens the contrast with the opposite-pole items.
- `wrk_work_rhythm_high` (P4)
  - C6: possible near-duplicate group G21 (wrk_work_rhythm_high, wrk_work_rhythm_high_3)
- `wrk_work_rhythm_low` (P4)
  - C6: possible near-duplicate group G22 (wrk_work_rhythm_low, wrk_work_rhythm_low_2)
- `wrk_problem_shape_low` (P3)
  - C1 (concern): "A clear goal and a clear way to know when they are done" — two conditions on the same pole; minor.
  - C6: possible near-duplicate group G18 (wrk_problem_shape_low, wrk_problem_shape_low_2)
- `wrk_scope_high` (P3)
  - C7 (concern): A comparison ("rather than", "more than") rated on a one-sided "like me" scale. A middle answer is ambiguous: like both, like neither, or no preference.
- `wrk_scope_low` (P4)
  - C6: possible near-duplicate group G20 (wrk_scope_low, wrk_scope_low_3)
- `wrk_role_focus_low` (P3)
  - C7 (concern): A comparison ("rather than", "more than") rated on a one-sided "like me" scale. A middle answer is ambiguous: like both, like neither, or no preference.
  - C6: possible near-duplicate group G19 (wrk_role_focus_low, wrk_role_focus_low_3)
- `wrk_feedback_horizon_high` (P3)
  - C8 (concern): Phrased as tolerance ("would be happy ... even if"), not preference. A student who prefers the other pole can still agree, which weakens the contrast with the opposite-pole items.
  - C6: possible near-duplicate group G16 (wrk_feedback_horizon_high, wrk_feedback_horizon_high_2, wrk_feedback_horizon_high_3)
- `wrk_feedback_horizon_low` (P4)
  - C6: possible near-duplicate group G17 (wrk_feedback_horizon_low, wrk_feedback_horizon_low_2)
- `wrk_output_visibility_low_2` (P3)
  - C7 (concern): A comparison ("rather than", "more than") rated on a one-sided "like me" scale. A middle answer is ambiguous: like both, like neither, or no preference.
- `wrk_output_visibility_low_3` (P1)
  - C7 (defect): Contrasts a "tricky" hidden problem with something that "looks impressive" — difficulty and visibility both change, so the answer cannot be attributed to visibility.
- `wrk_work_rhythm_high_3` (P4)
  - C6: possible near-duplicate group G21 (wrk_work_rhythm_high, wrk_work_rhythm_high_3)
- `wrk_work_rhythm_low_2` (P4)
  - C6: possible near-duplicate group G22 (wrk_work_rhythm_low, wrk_work_rhythm_low_2)
- `wrk_work_rhythm_low_3` (P2)
  - C8 (expert): "I work best when I can focus on one task ... without interruptions" measures preference for uninterrupted focus and self-rated performance ("work best"), not planned vs. reactive days. Needs the facet definition confirmed.
- `wrk_problem_shape_low_2` (P4)
  - C6: possible near-duplicate group G18 (wrk_problem_shape_low, wrk_problem_shape_low_2)
- `wrk_problem_shape_low_3` (P2)
  - C7 (concern): A comparison ("rather than", "more than") rated on a one-sided "like me" scale. A middle answer is ambiguous: like both, like neither, or no preference.
  - C8 (expert): "Improving something that already exists more than inventing something new" contrasts improving with inventing (novelty), not clear vs. open problems. Needs the facet definition confirmed.
- `wrk_scope_high_2` (P3)
  - C7 (concern): A comparison ("rather than", "more than") rated on a one-sided "like me" scale. A middle answer is ambiguous: like both, like neither, or no preference.
- `wrk_scope_high_3` (P3)
  - C5 (concern): "Help with whatever part of a project needs me most" sounds helpful and flexible; it may attract agreement regardless of scope preference.
- `wrk_scope_low_2` (P3)
  - C7 (concern): A comparison ("rather than", "more than") rated on a one-sided "like me" scale. A middle answer is ambiguous: like both, like neither, or no preference.
- `wrk_scope_low_3` (P4)
  - C6: possible near-duplicate group G20 (wrk_scope_low, wrk_scope_low_3)
- `wrk_role_focus_low_3` (P3)
  - C7 (concern): A comparison ("rather than", "more than") rated on a one-sided "like me" scale. A middle answer is ambiguous: like both, like neither, or no preference.
  - C6: possible near-duplicate group G19 (wrk_role_focus_low, wrk_role_focus_low_3)
- `wrk_feedback_horizon_high_2` (P4)
  - C6: possible near-duplicate group G16 (wrk_feedback_horizon_high, wrk_feedback_horizon_high_2, wrk_feedback_horizon_high_3)
- `wrk_feedback_horizon_high_3` (P3)
  - C5 (concern): "I would be patient" names a virtue; students may agree because patience sounds good, not because they prefer long feedback cycles.
  - C6: possible near-duplicate group G16 (wrk_feedback_horizon_high, wrk_feedback_horizon_high_2, wrk_feedback_horizon_high_3)
- `wrk_feedback_horizon_low_2` (P4)
  - C6: possible near-duplicate group G17 (wrk_feedback_horizon_low, wrk_feedback_horizon_low_2)
- `lrn_rating_1` (P3)
  - C5 (concern): All five learning statements describe a clearly desirable attitude and all are keyed high, so agreement may reflect wanting to look like a good learner. No low-keyed statement exists to check this.
- `lrn_rating_2` (P3)
  - C5 (concern): All five learning statements describe a clearly desirable attitude and all are keyed high, so agreement may reflect wanting to look like a good learner. No low-keyed statement exists to check this.
- `lrn_rating_3` (P3)
  - C5 (concern): All five learning statements describe a clearly desirable attitude and all are keyed high, so agreement may reflect wanting to look like a good learner. No low-keyed statement exists to check this.
- `lrn_rating_4` (P3)
  - C5 (concern): All five learning statements describe a clearly desirable attitude and all are keyed high, so agreement may reflect wanting to look like a good learner. No low-keyed statement exists to check this.
- `lrn_rating_5` (P3)
  - C5 (concern): All five learning statements describe a clearly desirable attitude and all are keyed high, so agreement may reflect wanting to look like a good learner. No low-keyed statement exists to check this.
- `exp_ui_frontend` (P3)
  - C7 (concern): A yes/no stem ("Have you ever ...?") is answered with frequency options ending in "Do it regularly". Readable, but the stem and options do not match grammatically.
- `exp_visual_interaction_design` (P3)
  - C7 (concern): A yes/no stem ("Have you ever ...?") is answered with frequency options ending in "Do it regularly". Readable, but the stem and options do not match grammatically.
- `exp_data_pipelines` (P2)
  - C7 (concern): A yes/no stem ("Have you ever ...?") is answered with frequency options ending in "Do it regularly". Readable, but the stem and options do not match grammatically.
  - C9 (expert): Beginner proxies (two-step sign-in, a scheduled reminder, an online form, planning an event, drawing a diagram, opening task manager, sorting a spreadsheet) are only loosely connected to the domain. Acceptable for information-only use if experts agree; must not be read as domain experience.
- `exp_embedded_hardware` (P3)
  - C7 (concern): A yes/no stem ("Have you ever ...?") is answered with frequency options ending in "Do it regularly". Readable, but the stem and options do not match grammatically.
- `exp_product_strategy` (P2)
  - C7 (concern): A yes/no stem ("Have you ever ...?") is answered with frequency options ending in "Do it regularly". Readable, but the stem and options do not match grammatically.
  - C9 (expert): Beginner proxies (two-step sign-in, a scheduled reminder, an online form, planning an event, drawing a diagram, opening task manager, sorting a spreadsheet) are only loosely connected to the domain. Acceptable for information-only use if experts agree; must not be read as domain experience.
- `exp_mobile_apps` (P3)
  - C7 (concern): A yes/no stem ("Have you ever ...?") is answered with frequency options ending in "Do it regularly". Readable, but the stem and options do not match grammatically.
- `exp_server_apis` (P2)
  - C7 (concern): A yes/no stem ("Have you ever ...?") is answered with frequency options ending in "Do it regularly". Readable, but the stem and options do not match grammatically.
  - C9 (expert): Beginner proxies (two-step sign-in, a scheduled reminder, an online form, planning an event, drawing a diagram, opening task manager, sorting a spreadsheet) are only loosely connected to the domain. Acceptable for information-only use if experts agree; must not be read as domain experience.
- `exp_ml_modeling` (P3)
  - C7 (concern): A yes/no stem ("Have you ever ...?") is answered with frequency options ending in "Do it regularly". Readable, but the stem and options do not match grammatically.
- `exp_ai_applications` (P1)
  - C7 (concern): A yes/no stem ("Have you ever ...?") is answered with frequency options ending in "Do it regularly". Readable, but the stem and options do not match grammatically.
  - C9 (defect): Asks about everyday consumer use (sharing files online; using an AI chat tool) that most students will have done. It does not indicate experience of the domain activity (running infrastructure; building with AI).
- `exp_cloud_infrastructure` (P1)
  - C7 (concern): A yes/no stem ("Have you ever ...?") is answered with frequency options ending in "Do it regularly". Readable, but the stem and options do not match grammatically.
  - C9 (defect): Asks about everyday consumer use (sharing files online; using an AI chat tool) that most students will have done. It does not indicate experience of the domain activity (running infrastructure; building with AI).
- `exp_automation_reliability` (P2)
  - C7 (concern): A yes/no stem ("Have you ever ...?") is answered with frequency options ending in "Do it regularly". Readable, but the stem and options do not match grammatically.
  - C9 (expert): Beginner proxies (two-step sign-in, a scheduled reminder, an online form, planning an event, drawing a diagram, opening task manager, sorting a spreadsheet) are only loosely connected to the domain. Acceptable for information-only use if experts agree; must not be read as domain experience.
- `exp_security_defense` (P2)
  - C7 (concern): A yes/no stem ("Have you ever ...?") is answered with frequency options ending in "Do it regularly". Readable, but the stem and options do not match grammatically.
  - C9 (expert): Beginner proxies (two-step sign-in, a scheduled reminder, an online form, planning an event, drawing a diagram, opening task manager, sorting a spreadsheet) are only loosely connected to the domain. Acceptable for information-only use if experts agree; must not be read as domain experience.
- `exp_quality_testing` (P3)
  - C7 (concern): A yes/no stem ("Have you ever ...?") is answered with frequency options ending in "Do it regularly". Readable, but the stem and options do not match grammatically.
- `exp_low_level_systems` (P2)
  - C3 (concern): "Task manager" is a Windows-specific name; students using other systems (or only phones) may not recognise it.
  - C7 (concern): A yes/no stem ("Have you ever ...?") is answered with frequency options ending in "Do it regularly". Readable, but the stem and options do not match grammatically.
  - C9 (expert): Beginner proxies (two-step sign-in, a scheduled reminder, an online form, planning an event, drawing a diagram, opening task manager, sorting a spreadsheet) are only loosely connected to the domain. Acceptable for information-only use if experts agree; must not be read as domain experience.
- `exp_system_design` (P2)
  - C7 (concern): A yes/no stem ("Have you ever ...?") is answered with frequency options ending in "Do it regularly". Readable, but the stem and options do not match grammatically.
  - C9 (expert): Beginner proxies (two-step sign-in, a scheduled reminder, an online form, planning an event, drawing a diagram, opening task manager, sorting a spreadsheet) are only loosely connected to the domain. Acceptable for information-only use if experts agree; must not be read as domain experience.
- `cmp_ai_vs_ml` (P3)
  - C7 (concern): Two-option comparisons offer "None of these" but no "Both equally". A student who likes both must pick one or say "None". With two options, "Neither" would also read more naturally than "None of these" (RD-9).
  - C9 (concern): Declared evidence type is "interest" (a career-evidence channel), while each rubric says "Not career-fit evidence". The record cannot express the intended descriptive role; the adaptive engine does not use these items. Decision RD-9 / RD-11.
- `cmp_cloud_vs_devops` (P3)
  - C7 (concern): Two-option comparisons offer "None of these" but no "Both equally". A student who likes both must pick one or say "None". With two options, "Neither" would also read more naturally than "None of these" (RD-9).
  - C9 (concern): Declared evidence type is "interest" (a career-evidence channel), while each rubric says "Not career-fit evidence". The record cannot express the intended descriptive role; the adaptive engine does not use these items. Decision RD-9 / RD-11.
- `cmp_web_vs_mobile` (P3)
  - C7 (concern): Two-option comparisons offer "None of these" but no "Both equally". A student who likes both must pick one or say "None". With two options, "Neither" would also read more naturally than "None of these" (RD-9).
  - C9 (concern): Declared evidence type is "interest" (a career-evidence channel), while each rubric says "Not career-fit evidence". The record cannot express the intended descriptive role; the adaptive engine does not use these items. Decision RD-9 / RD-11.
- `pick_activities` (P3)
  - C9 (concern): Declared evidence type is "interest" (a career-evidence channel), while each rubric says "Not career-fit evidence". The record cannot express the intended descriptive role; the adaptive engine does not use these items. Decision RD-9 / RD-11.
- `scn_timetable_problem` (P3)
  - C10 (concern): Set in school contexts ("a school event", "your school", "a teacher offers", "homework-sharing app", "classmates"). College students may find these juvenile; a college, club or internship setting would fit the intended audience better.
- `scn_learning_stuck` (P2)
  - C5 (concern): Each scenario has two acceptable-sounding options and one that reads as giving up. The "There is no right answer" note conflicts with an obvious wrong answer.
  - C9 (expert): "Take a break / put it aside and try again another day" is mapped to high learning willingness; it could also indicate avoidance. Confirm the mapping.
- `cmp_sysprog_vs_sysarch` (P3)
  - C7 (concern): Two-option comparisons offer "None of these" but no "Both equally". A student who likes both must pick one or say "None". With two options, "Neither" would also read more naturally than "None of these" (RD-9).
  - C9 (concern): Declared evidence type is "interest" (a career-evidence channel), while each rubric says "Not career-fit evidence". The record cannot express the intended descriptive role; the adaptive engine does not use these items. Decision RD-9 / RD-11.
- `cmp_qa_vs_devops` (P3)
  - C1 (concern): Option 2 bundles "updates and monitoring" (release automation and service monitoring).
  - C7 (concern): Two-option comparisons offer "None of these" but no "Both equally". A student who likes both must pick one or say "None". With two options, "Neither" would also read more naturally than "None of these" (RD-9).
  - C9 (concern): Declared evidence type is "interest" (a career-evidence channel), while each rubric says "Not career-fit evidence". The record cannot express the intended descriptive role; the adaptive engine does not use these items. Decision RD-9 / RD-11.
- `cmp_build_vs_design` (P3)
  - C7 (concern): Two-option comparisons offer "None of these" but no "Both equally". A student who likes both must pick one or say "None". With two options, "Neither" would also read more naturally than "None of these" (RD-9).
  - C9 (concern): Declared evidence type is "interest" (a career-evidence channel), while each rubric says "Not career-fit evidence". The record cannot express the intended descriptive role; the adaptive engine does not use these items. Decision RD-9 / RD-11.
- `cmp_design_vs_product` (P3)
  - C7 (concern): Two-option comparisons offer "None of these" but no "Both equally". A student who likes both must pick one or say "None". With two options, "Neither" would also read more naturally than "None of these" (RD-9).
  - C9 (concern): Declared evidence type is "interest" (a career-evidence channel), while each rubric says "Not career-fit evidence". The record cannot express the intended descriptive role; the adaptive engine does not use these items. Decision RD-9 / RD-11.
- `cmp_security_vs_testing` (P3)
  - C7 (concern): Two-option comparisons offer "None of these" but no "Both equally". A student who likes both must pick one or say "None". With two options, "Neither" would also read more naturally than "None of these" (RD-9).
  - C9 (concern): Declared evidence type is "interest" (a career-evidence channel), while each rubric says "Not career-fit evidence". The record cannot express the intended descriptive role; the adaptive engine does not use these items. Decision RD-9 / RD-11.
- `cmp_logic_vs_data` (P3)
  - C7 (concern): Two-option comparisons offer "None of these" but no "Both equally". A student who likes both must pick one or say "None". With two options, "Neither" would also read more naturally than "None of these" (RD-9).
  - C9 (concern): Declared evidence type is "interest" (a career-evidence channel), while each rubric says "Not career-fit evidence". The record cannot express the intended descriptive role; the adaptive engine does not use these items. Decision RD-9 / RD-11.
- `cmp_device_vs_computer` (P3)
  - C7 (concern): Two-option comparisons offer "None of these" but no "Both equally". A student who likes both must pick one or say "None". With two options, "Neither" would also read more naturally than "None of these" (RD-9).
  - C9 (concern): Declared evidence type is "interest" (a career-evidence channel), while each rubric says "Not career-fit evidence". The record cannot express the intended descriptive role; the adaptive engine does not use these items. Decision RD-9 / RD-11.
- `cmp_learning_vs_data` (P3)
  - C1 (concern): Option 2 bundles three aims ("complete, tidy and delivered on time") against a single aim in option 1.
  - C7 (concern): Two-option comparisons offer "None of these" but no "Both equally". A student who likes both must pick one or say "None". With two options, "Neither" would also read more naturally than "None of these" (RD-9).
  - C9 (concern): Declared evidence type is "interest" (a career-evidence channel), while each rubric says "Not career-fit evidence". The record cannot express the intended descriptive role; the adaptive engine does not use these items. Decision RD-9 / RD-11.
- `cmp_capacity_vs_protection` (P3)
  - C7 (concern): Two-option comparisons offer "None of these" but no "Both equally". A student who likes both must pick one or say "None". With two options, "Neither" would also read more naturally than "None of these" (RD-9).
  - C9 (concern): Declared evidence type is "interest" (a career-evidence channel), while each rubric says "Not career-fit evidence". The record cannot express the intended descriptive role; the adaptive engine does not use these items. Decision RD-9 / RD-11.
- `cmp_app_layer` (P3)
  - C7 (concern): Two-option comparisons offer "None of these" but no "Both equally". A student who likes both must pick one or say "None". With two options, "Neither" would also read more naturally than "None of these" (RD-9).
  - C9 (concern): Declared evidence type is "interest" (a career-evidence channel), while each rubric says "Not career-fit evidence". The record cannot express the intended descriptive role; the adaptive engine does not use these items. Decision RD-9 / RD-11.
- `cmp_ai_use_vs_decide` (P3)
  - C7 (concern): Two-option comparisons offer "None of these" but no "Both equally". A student who likes both must pick one or say "None". With two options, "Neither" would also read more naturally than "None of these" (RD-9).
  - C9 (concern): Declared evidence type is "interest" (a career-evidence channel), while each rubric says "Not career-fit evidence". The record cannot express the intended descriptive role; the adaptive engine does not use these items. Decision RD-9 / RD-11.
- `scn_slow_app` (P2)
  - C9 (expert): "Go through each step of using the app, one by one" (mapped to systematic thinking) could equally be read as investigating the cause (analytical).
  - C10 (concern): Set in school contexts ("a school event", "your school", "a teacher offers", "homework-sharing app", "classmates"). College students may find these juvenile; a college, club or internship setting would fit the intended audience better.
- `scn_poster_check` (P3)
  - C10 (concern): Set in school contexts ("a school event", "your school", "a teacher offers", "homework-sharing app", "classmates"). College students may find these juvenile; a college, club or internship setting would fit the intended audience better.
- `scn_open_or_clear` (P3)
  - C10 (concern): Set in school contexts ("a school event", "your school", "a teacher offers", "homework-sharing app", "classmates"). College students may find these juvenile; a college, club or internship setting would fit the intended audience better.
- `scn_team_role` (P1)
  - C7 (defect): The low-pole option ("Film and edit the video yourself") ties hands-on making to one specific skill. A student who prefers making things but dislikes video editing is pushed to the other option.
- `scn_club_app_first` (P3)
  - C2 (concern): "Which part would you most like to start with?" asks about order of work, which a student may answer by logic ("design first") rather than interest.
  - C9 (concern): Declared evidence type is "interest" (a career-evidence channel), while each rubric says "Not career-fit evidence". The record cannot express the intended descriptive role; the adaptive engine does not use these items. Decision RD-9 / RD-11.
- `scn_robot_team` (P3)
  - C9 (concern): Declared evidence type is "interest" (a career-evidence channel), while each rubric says "Not career-fit evidence". The record cannot express the intended descriptive role; the adaptive engine does not use these items. Decision RD-9 / RD-11.
  - C10 (concern): Set in school contexts ("a school event", "your school", "a teacher offers", "homework-sharing app", "classmates"). College students may find these juvenile; a college, club or internship setting would fit the intended audience better.
- `scn_learning_new_tool` (P3)
  - C5 (concern): Each scenario has two acceptable-sounding options and one that reads as giving up. The "There is no right answer" note conflicts with an obvious wrong answer.
- `scn_learning_feedback` (P2)
  - C5 (concern): Each scenario has two acceptable-sounding options and one that reads as giving up. The "There is no right answer" note conflicts with an obvious wrong answer.
  - C9 (expert): "Take a break / put it aside and try again another day" is mapped to high learning willingness; it could also indicate avoidance. Confirm the mapping.
- `pick_behind_scenes` (P3)
  - C9 (concern): Declared evidence type is "interest" (a career-evidence channel), while each rubric says "Not career-fit evidence". The record cannot express the intended descriptive role; the adaptive engine does not use these items. Decision RD-9 / RD-11.
- `pick_ai_and_data` (P3)
  - C9 (concern): Declared evidence type is "interest" (a career-evidence channel), while each rubric says "Not career-fit evidence". The record cannot express the intended descriptive role; the adaptive engine does not use these items. Decision RD-9 / RD-11.

## Disagreements

Record any question where you disagree with another reviewer or with the developer audit in the disagreement log (`docs/v2/V2_EXPERT_REVIEW_WORKFLOW.md` §5). Do not resolve disagreements by editing this sheet.
