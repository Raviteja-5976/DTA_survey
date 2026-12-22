# Question Language Progression — Proposal

**Status: Historical proposal; approved wording is in use.** The current prompts and
option labels are in [`data/questions.json`](../../data/questions.json). This document
records the wording proposal and is not the source of truth for the live question bank.

## Goal

Use accessible, real-world language throughout the 14 common questions, then
introduce more technology-oriented examples and career terms in the adaptive
alternatives. Students must be able to answer from their interests,
preferences, reasoning, motivation, or aspirations even if they have never
used or heard of the technology mentioned.

## Proposed progression

| Existing question IDs | Intended language | Wording direction |
|---|---|---|
| `Q_C01`–`Q_C14` | Beginner-friendly everyday language | Use realistic situations, interests, preferences, and simple reasoning. Do not use specialist technical terms or require coding or technology knowledge. |
| `Q_A01`–`Q_A16` | More technology-oriented and career-specific | Use a wider range of terms across the adaptive bank, tied to each question's existing scenario and career focus. Explain unfamiliar terms briefly in the prompt or option. |
| Student session questions 15–20 | Six selected adaptive alternatives | Let the selected set expose each student to a few relevant technical concepts. The exact concepts should vary with the selected questions; do not require every session to cover every term. |

This progression changes proposed wording only. The common/adaptive quotas,
selection algorithm, question IDs, option IDs, schemas, evidence categories,
dimensions, career mappings, and scoring architecture remain unchanged.

## Suggested distribution of technical concepts

During an approved wording pass, distribute concepts across adaptive questions
whose **existing** scenarios and mappings already support them. Keep these
specialist terms out of all common questions:

| Existing career context | Possible terms to introduce |
|---|---|
| Software and connected services | API, debugging |
| Data and analytics | SQL, database |
| AI and pattern discovery | machine learning |
| Cybersecurity and trust | encryption |
| Cloud and operations | cloud infrastructure, automation |
| Robotics and connected devices | IoT |
| Product and design | UI/UX |

These are coverage suggestions, not fixed assignments to question IDs. The
final term placement should follow each existing question's intent and
mappings. Some concepts may appear in more than one alternative so different
adaptive selections can still provide varied exposure. Avoid placing terms
where they would distort an existing `existing_knowledge` item into a scored
knowledge check.

## Wording guardrails

- Define or contextualize a term at first use in the question itself. For
  example, describe an API as a way one app requests information from another
  service, rather than asking students to define “API.”
- Ask whether the situation or kind of work sounds interesting, satisfying, or
  worth exploring—not whether the student recognizes the term.
- Do not use correct/incorrect answers, prerequisite assumptions, or technical
  recall as a basis for choosing an option.
- Keep answer options parallel in tone and desirability. Do not make the
  technology-rich option sound inherently more impressive.
- Keep `Q_C01`–`Q_C14` free of specialist terminology. The later common
  questions may use ordinary technology-related examples, but they must remain
  answerable without prior exposure.
- Use specialist terms only in adaptive alternatives, with a short plain-language
  explanation when the term may be unfamiliar.
- Use only terms that clarify the existing scenario. Do not force the full
  vocabulary list into every question or every student's six-question set.

Illustrative adaptive-option wording only—not a proposed replacement question:

> “Would you enjoy planning how an app asks another service for information
> through an API—a way for one app to request information from another?”

The student can respond to the described activity without knowing the acronym.

## Approval and validation before implementation

After approval, review each proposed wording change against the existing
question's ID, option IDs, evidence category, dimension signals, career
mappings, and scoring rationale. Keep those structures unchanged. Then check
that:

1. All 14 common questions remain understandable without technical background
   and contain no specialist technical terminology.
2. Adaptive alternatives collectively distribute the listed concepts without
   overloading individual prompts.
3. No prompt or option requires technical knowledge to answer.
4. All current schemas, IDs, options, mappings, and scoring invariants remain
   intact.
5. Representative selected sets still offer varied exposure to several
   concepts, without changing adaptive-selection logic.

## Question-by-question proposal

The wording below is a draft for review, not approved question-bank content.
Each item retains its current ID and A–D option IDs. Proposed options are kept
in the same A–D semantic positions as the existing choices so the current
option mappings can be preserved without reordering.

### Mapping notation and preservation rule

In the metadata below, `D` lists the exact existing option-level
`dimensionSignals`, and `C` lists the exact existing `careerAffinityHints`.
`T-D` and `T-C` are the question's existing `targetDimensions` and
`targetCareers`. All listed values and identifiers are to remain unchanged.
Primary and secondary evidence categories are also listed. Existing
`evidenceContributions`, adaptive metadata, scoring rationales, and any other
question fields are unchanged as well; they are not duplicated in the compact
tables below. A dash means the existing option has no career-affinity hint.

### Common questions: Q_C01–Q_C08

These drafts use familiar situations and preferences, avoiding specialist
vocabulary and assuming no technical background.

#### Q_C01

**Current wording:** “Your neighborhood center is hosting a weekend tech-and-community showcase and asks you to help run one station. Which activity sounds most fun to spend your Saturday on?”  
**Current context:** “Imagine picking a hands-on role purely for enjoyment, with no prior technical background needed.”

**Proposed wording:** Your neighborhood is holding a community open day with several activity stations. Which role would you most enjoy taking on?

**Proposed options:**
- **A:** Make clear signs, a simple map, and an easy welcome area so visitors can find their way.
- **B:** Set up lights and a visitor counter that respond when people enter.
- **C:** Notice which activities draw the most visitors and when the space is busiest.
- **D:** Help keep tickets, equipment, and backup plans organized so the event runs reliably.

**Why this is better:** It starts with a familiar community event and presents design, hands-on devices, pattern-finding, and reliability as equally worthwhile preferences.

**Metadata to preserve:** Primary `interest`; secondary `motivation`. `T-D={design_thinking, creative_expression, physical_and_spatial, analytical_thinking, quantitative_and_pattern, security_and_risk_mindset, systems_and_infrastructure}`; `T-C={ui-ux-product-design, mobile-game-development, robotics-iot, data-science-analytics, cybersecurity, cloud-devops, blockchain-web3}`.

| Option | Existing mapping to preserve |
|---|---|
| A | D `{design_thinking:0.9, creative_expression:0.75, interactive_experience_focus:0.65}`; C `{ui-ux-product-design:0.9, mobile-game-development:0.55, software-development:0.4}` |
| B | D `{physical_and_spatial:0.95, technical_curiosity:0.75, problem_solving:0.6}`; C `{robotics-iot:0.95, systems-os-engineering:0.45}` |
| C | D `{analytical_thinking:0.85, quantitative_and_pattern:0.9, attention_to_detail:0.55}`; C `{data-science-analytics:0.9, ai-ml:0.55}` |
| D | D `{security_and_risk_mindset:0.85, systems_and_infrastructure:0.8, attention_to_detail:0.7}`; C `{cybersecurity:0.8, cloud-devops:0.75, blockchain-web3:0.6}` |

**Prior-knowledge check:** Pass. No option asks how a device works; each describes a role a beginner can choose by preference.

#### Q_C02

**Current wording:** “You have a free evening to watch one short documentary episode about modern technology. Which story grabs your curiosity first?”  
**Current context:** “Pick the topic you would genuinely choose to watch out of personal interest.”

**Proposed wording:** You have time to watch one short story about a project that helps people. Which one would you choose?

**Proposed options:**
- **A:** A team helps a computer recognize and translate endangered languages by studying many recorded examples.
- **B:** Investigators trace an online scam and help a hospital protect its computer systems.
- **C:** Two friends turn notebook sketches into a puzzle game people can play on their phones.
- **D:** A team keeps live sports video running smoothly for viewers around the world.

**Why this is better:** It keeps the documentary-choice format but makes the four interests understandable without requiring terms such as machine learning or infrastructure.

**Metadata to preserve:** Primary `interest`; secondary `aspiration`. `T-D={technical_curiosity, analytical_thinking, quantitative_and_pattern, security_and_risk_mindset, creative_expression, interactive_experience_focus, systems_and_infrastructure}`; `T-C={ai-ml, data-science-analytics, cybersecurity, blockchain-web3, mobile-game-development, ui-ux-product-design, cloud-devops, systems-os-engineering}`.

| Option | Existing mapping to preserve |
|---|---|
| A | D `{technical_curiosity:0.85, analytical_thinking:0.8, quantitative_and_pattern:0.75}`; C `{ai-ml:0.95, data-science-analytics:0.6}` |
| B | D `{security_and_risk_mindset:0.95, analytical_thinking:0.8, attention_to_detail:0.7}`; C `{cybersecurity:0.95, blockchain-web3:0.45}` |
| C | D `{creative_expression:0.9, interactive_experience_focus:0.9, design_thinking:0.65}`; C `{mobile-game-development:0.95, ui-ux-product-design:0.65, software-development:0.45}` |
| D | D `{systems_and_infrastructure:0.95, problem_solving:0.7, logical_thinking:0.65}`; C `{cloud-devops:0.9, systems-os-engineering:0.75}` |

**Prior-knowledge check:** Pass. The stories explain what each project does; students choose what interests them, not what they already understand.

#### Q_C03

**Current wording:** “A friendly local bakery wants to improve how it operates day to day and invites your ideas. Which part sounds most interesting to explore?”  
**Current context:** “Every role helps the bakery succeed in a different way.”

**Proposed wording:** A neighborhood bakery asks for ideas to make its daily work better. Which project would you be most curious to explore?

**Proposed options:**
- **A:** Plan an order-ahead service and a rewards card that regular customers would enjoy using.
- **B:** Compare sales over time to see which items sell out on busy or rainy days.
- **C:** Place simple temperature monitors near ovens and fridges to give an early warning if conditions change.
- **D:** Create a shared record that lets the bakery and its farms check where ingredients came from.

**Why this is better:** It uses a familiar small business and explains the outcomes in plain language while keeping product, data, physical devices, and trusted records distinct.

**Metadata to preserve:** Primary `interest`; secondary `reasoning`. `T-D={interactive_experience_focus, quantitative_and_pattern, physical_and_spatial, logical_thinking, security_and_risk_mindset}`; `T-C={software-development, mobile-game-development, data-science-analytics, ai-ml, robotics-iot, cloud-devops, blockchain-web3}`.

| Option | Existing mapping to preserve |
|---|---|
| A | D `{interactive_experience_focus:0.85, design_thinking:0.7, problem_solving:0.65}`; C `{software-development:0.85, mobile-game-development:0.75, ui-ux-product-design:0.65}` |
| B | D `{quantitative_and_pattern:0.9, analytical_thinking:0.85, attention_to_detail:0.6}`; C `{data-science-analytics:0.9, ai-ml:0.7}` |
| C | D `{physical_and_spatial:0.9, systems_and_infrastructure:0.75, problem_solving:0.65}`; C `{robotics-iot:0.95, cloud-devops:0.5}` |
| D | D `{security_and_risk_mindset:0.8, logical_thinking:0.8, attention_to_detail:0.7}`; C `{blockchain-web3:0.95, cybersecurity:0.45, software-development:0.35}` |

**Prior-knowledge check:** Pass. The monitor and shared-record ideas are described by their purpose; no technical setup knowledge is needed.

#### Q_C04

**Current wording:** “When you pause and wonder 'wait, how does that everyday technology actually work under the hood?', which mystery hooks you most?”  
**Current context:** “Think about the question that would make you look up an explainer video.”

**Proposed wording:** Which everyday mystery would you be most likely to explore in a video or conversation?

**Proposed options:**
- **A:** How a laptop keeps many open apps working without slowing to a stop.
- **B:** How a photo app can find the same pet in pictures taken in different places.
- **C:** How a group of computers can keep a shared record that no one person can quietly change.
- **D:** How a delivery robot notices obstacles and stays balanced on uneven ground.

**Why this is better:** It invites curiosity through concrete examples and removes the expectation that students already know how the technology works.

**Metadata to preserve:** Primary `interest`; secondary `motivation`. `T-D={technical_curiosity, systems_and_infrastructure, quantitative_and_pattern, security_and_risk_mindset, physical_and_spatial}`; `T-C={systems-os-engineering, cloud-devops, ai-ml, data-science-analytics, blockchain-web3, cybersecurity, robotics-iot}`.

| Option | Existing mapping to preserve |
|---|---|
| A | D `{technical_curiosity:0.9, systems_and_infrastructure:0.85, logical_thinking:0.75}`; C `{systems-os-engineering:0.95, cloud-devops:0.65}` |
| B | D `{technical_curiosity:0.85, quantitative_and_pattern:0.8, analytical_thinking:0.75}`; C `{ai-ml:0.95, data-science-analytics:0.55}` |
| C | D `{security_and_risk_mindset:0.85, logical_thinking:0.85, technical_curiosity:0.75}`; C `{blockchain-web3:0.95, cybersecurity:0.55}` |
| D | D `{physical_and_spatial:0.95, technical_curiosity:0.85, problem_solving:0.65}`; C `{robotics-iot:0.95, ai-ml:0.45, systems-os-engineering:0.4}` |

**Prior-knowledge check:** Pass. Each option asks which mystery is appealing, not for an explanation or technical answer.

#### Q_C05

**Current wording:** “You arrive at a busy train station and notice commuters repeatedly getting stuck at the self-service ticket kiosk. What is your first instinct to investigate?”  
**Current context:** “There is no coding here—only how you naturally diagnose an everyday breakdown.”

**Proposed wording:** At a busy station, several people have trouble buying tickets from a self-service screen. What would you be most interested in checking first?

**Proposed options:**
- **A:** Watch people use the screen to see which label or step is confusing.
- **B:** Check whether the problem happens mainly when the station is busiest and many machines are in use.
- **C:** Try a few unusual sequences, such as going back twice, to find where the instructions stop making sense.
- **D:** Check whether the screen, card reader, or ticket printer is physically stuck or misaligned.

**Why this is better:** It uses a realistic service problem and keeps the response focused on a student's natural way of investigating it.

**Metadata to preserve:** Primary `reasoning`; secondary `interest`. `T-D={design_thinking, systems_and_infrastructure, logical_thinking, attention_to_detail, physical_and_spatial, problem_solving}`; `T-C={ui-ux-product-design, cloud-devops, software-development, cybersecurity, robotics-iot, systems-os-engineering}`.

| Option | Existing mapping to preserve |
|---|---|
| A | D `{design_thinking:0.95, interactive_experience_focus:0.75, analytical_thinking:0.5}`; C `{ui-ux-product-design:0.95, mobile-game-development:0.45}` |
| B | D `{systems_and_infrastructure:0.9, analytical_thinking:0.75, problem_solving:0.7}`; C `{cloud-devops:0.9, systems-os-engineering:0.65}` |
| C | D `{logical_thinking:0.85, attention_to_detail:0.85, problem_solving:0.8}`; C `{software-development:0.85, cybersecurity:0.65, blockchain-web3:0.45}` |
| D | D `{physical_and_spatial:0.9, problem_solving:0.8, attention_to_detail:0.65}`; C `{robotics-iot:0.85, systems-os-engineering:0.65}` |

**Prior-knowledge check:** Pass. No option requires coding or familiarity with station equipment; all describe ordinary observations.

#### Q_C06

**Current wording:** “A friend forwards a viral post claiming '80% of people prefer Drink X!' based on a quick online survey. What question pops into your head first?”  
**Current context:** “How do you naturally evaluate bold digital claims?”

**Proposed wording:** A popular post says that “80% of people prefer Drink X,” based on a quick online poll. What would you wonder about first?

**Proposed options:**
- **A:** How many people answered, who they were, and whether the post left out important results.
- **B:** Whether some people or automated accounts could have voted more than once.
- **C:** Whether the poll's wording or layout pushed people toward one answer.
- **D:** Whether the poll could keep working and count responses when many people took part at once.

**Why this is better:** The wording avoids statistical jargon while keeping the four distinct interests: evidence quality, trust, user experience, and reliable operation.

**Metadata to preserve:** Primary `reasoning`; secondary `existing_knowledge`. `T-D={analytical_thinking, quantitative_and_pattern, security_and_risk_mindset, design_thinking, systems_and_infrastructure}`; `T-C={data-science-analytics, ai-ml, cybersecurity, blockchain-web3, ui-ux-product-design, cloud-devops}`.

| Option | Existing mapping to preserve |
|---|---|
| A | D `{analytical_thinking:0.9, quantitative_and_pattern:0.9, attention_to_detail:0.7}`; C `{data-science-analytics:0.95, ai-ml:0.65}` |
| B | D `{security_and_risk_mindset:0.95, attention_to_detail:0.75, logical_thinking:0.65}`; C `{cybersecurity:0.9, blockchain-web3:0.8}` |
| C | D `{design_thinking:0.9, interactive_experience_focus:0.7, analytical_thinking:0.6}`; C `{ui-ux-product-design:0.9, software-development:0.45}` |
| D | D `{systems_and_infrastructure:0.85, technical_curiosity:0.8, problem_solving:0.65}`; C `{cloud-devops:0.85, systems-os-engineering:0.7, software-development:0.5}` |

**Prior-knowledge check:** Pass. The question asks what the student would question; no statistics or security terminology must be recognized.

#### Q_C07

**Current wording:** “Imagine you and three friends are inventing a brand-new tabletop board game. Which part of designing the rules do you naturally take charge of?”  
**Current context:** “Notice which type of thinking feels most natural to you.”

**Proposed wording:** You and a few friends are making a new board game. Which part would you most enjoy helping with?

**Proposed options:**
- **A:** Look for a rule combination that could let someone take an unfair shortcut.
- **B:** Adjust the chances and point values so the game feels fair and stays interesting.
- **C:** Create the setting, characters, and surprises that make the game memorable.
- **D:** Put the rules in a clear order so a new player can start without confusion.

**Why this is better:** The simpler setup makes fairness, patterns, creativity, and clear instructions equally accessible ways to contribute.

**Metadata to preserve:** Primary `reasoning`; secondary `interest`. `T-D={security_and_risk_mindset, quantitative_and_pattern, creative_expression, logical_thinking, design_thinking, problem_solving}`; `T-C={blockchain-web3, cybersecurity, data-science-analytics, mobile-game-development, ui-ux-product-design, software-development}`.

| Option | Existing mapping to preserve |
|---|---|
| A | D `{security_and_risk_mindset:0.9, logical_thinking:0.8, attention_to_detail:0.75}`; C `{blockchain-web3:0.85, cybersecurity:0.85}` |
| B | D `{quantitative_and_pattern:0.9, analytical_thinking:0.8, logical_thinking:0.7}`; C `{data-science-analytics:0.75, ai-ml:0.65, mobile-game-development:0.65}` |
| C | D `{creative_expression:0.95, interactive_experience_focus:0.85, design_thinking:0.7}`; C `{mobile-game-development:0.95, ui-ux-product-design:0.75}` |
| D | D `{logical_thinking:0.85, problem_solving:0.75, design_thinking:0.75}`; C `{software-development:0.85, ui-ux-product-design:0.65, systems-os-engineering:0.4}` |

**Prior-knowledge check:** Pass. The activity is a familiar game-design scenario and uses no technical vocabulary.

#### Q_C08

**Current wording:** “A community makerspace is cluttered with shared tools, cables, and manuals, and projects keep getting delayed. How would you organize it?”  
**Current context:** “Pick the approach that feels most natural to how you bring order to chaos.”

**Proposed wording:** A community workshop has shared tools and supplies that are often hard to find, delaying projects. Which improvement would you most want to organize?

**Proposed options:**
- **A:** Set up a clear sign-out routine and labeled places so tools are easy to return.
- **B:** Arrange work areas around how people move and make beginner instructions easy to see.
- **C:** Keep a simple record of which tools break or are often needed so the group can plan purchases.
- **D:** Create a check-in record and safety routine for equipment that needs extra care.

**Why this is better:** It keeps the practical setting while making process, human-centered layout, evidence, and safety easy to compare without specialist terms.

**Metadata to preserve:** Primary `reasoning`; secondary `motivation`. `T-D={systems_and_infrastructure, attention_to_detail, physical_and_spatial, design_thinking, analytical_thinking, security_and_risk_mindset}`; `T-C={cloud-devops, systems-os-engineering, robotics-iot, ui-ux-product-design, data-science-analytics, cybersecurity, blockchain-web3}`.

| Option | Existing mapping to preserve |
|---|---|
| A | D `{systems_and_infrastructure:0.9, attention_to_detail:0.8, logical_thinking:0.75}`; C `{cloud-devops:0.9, systems-os-engineering:0.75}` |
| B | D `{design_thinking:0.85, physical_and_spatial:0.85, interactive_experience_focus:0.55}`; C `{ui-ux-product-design:0.8, robotics-iot:0.7}` |
| C | D `{analytical_thinking:0.85, quantitative_and_pattern:0.8, problem_solving:0.7}`; C `{data-science-analytics:0.9, software-development:0.5}` |
| D | D `{security_and_risk_mindset:0.9, attention_to_detail:0.8, systems_and_infrastructure:0.6}`; C `{cybersecurity:0.9, blockchain-web3:0.65}` |

**Prior-knowledge check:** Pass. Students choose an organizing approach using ordinary workshop experience.

### Common questions: Q_C09–Q_C14

These remain beginner-friendly and use ordinary language only. They may refer
to everyday apps, devices, services, or information, but they do not introduce
specialist terms. The two existing-knowledge items remain neutral familiarity
checks with a “none yet” option, not scored knowledge tests.

#### Q_C09

**Current wording:** “Think about a moment when finishing a personal or group task made you feel genuinely proud. What gave you the biggest rush of satisfaction?”  
**Current context:** “Focus on what feels rewarding to you emotionally.”

**Proposed wording:** Think of a project or task that felt rewarding to finish. Which outcome would give you the greatest sense of satisfaction?

**Proposed options:**
- **A:** Seeing someone use something you helped create and find it clear and enjoyable.
- **B:** Finding a small clue that explains why a process is not working as expected.
- **C:** Watching a device or routine work reliably without someone having to manage every step.
- **D:** Discovering a pattern or simple rule that makes a complicated situation easier to understand.

**Why this is better:** It asks about intrinsic reward rather than “rush,” while giving the four existing motivation directions comparable, concrete outcomes.

**Metadata to preserve:** Primary `motivation`; secondary `aspiration`. `T-D={design_thinking, interactive_experience_focus, analytical_thinking, attention_to_detail, physical_and_spatial, systems_and_infrastructure, logical_thinking, quantitative_and_pattern}`; `T-C={ui-ux-product-design, mobile-game-development, software-development, cybersecurity, data-science-analytics, systems-os-engineering, robotics-iot, cloud-devops, ai-ml, blockchain-web3}`.

| Option | Existing mapping to preserve |
|---|---|
| A | D `{design_thinking:0.85, interactive_experience_focus:0.9, creative_expression:0.75}`; C `{ui-ux-product-design:0.85, mobile-game-development:0.85, software-development:0.65}` |
| B | D `{analytical_thinking:0.85, attention_to_detail:0.9, problem_solving:0.8}`; C `{cybersecurity:0.85, data-science-analytics:0.75, systems-os-engineering:0.7}` |
| C | D `{systems_and_infrastructure:0.85, physical_and_spatial:0.8, technical_curiosity:0.75}`; C `{robotics-iot:0.85, cloud-devops:0.85}` |
| D | D `{logical_thinking:0.85, quantitative_and_pattern:0.8, technical_curiosity:0.8}`; C `{ai-ml:0.85, blockchain-web3:0.7, data-science-analytics:0.7}` |

**Prior-knowledge check:** Pass. The question uses everyday language and asks what kind of outcome feels rewarding, not what the student already knows.

#### Q_C10

**Current wording:** “When learning a brand-new skill gets tough, what keeps you motivated to stick with it instead of giving up?”  
**Current context:** “Everyone hits tricky moments when learning—what helps you push through?”

**Proposed wording:** When learning something new becomes challenging, what would most encourage you to keep going?

**Proposed options:**
- **A:** Knowing the work could help protect people's privacy and keep their information safe.
- **B:** Seeing and trying small improvements to an app, game, or other experience as you learn.
- **C:** Gradually understanding how the parts of a device or service work together.
- **D:** Treating each setback as a small experiment: change one thing, observe what happens, and learn from it.

**Why this is better:** It avoids framing persistence as “not giving up” and presents protection, visible progress, deeper understanding, and experimentation without ranking them.

**Metadata to preserve:** Primary `motivation`; secondary `reasoning`. `T-D={security_and_risk_mindset, interactive_experience_focus, technical_curiosity, analytical_thinking, problem_solving}`; `T-C={cybersecurity, blockchain-web3, mobile-game-development, ui-ux-product-design, software-development, systems-os-engineering, robotics-iot, ai-ml, data-science-analytics, cloud-devops}`.

| Option | Existing mapping to preserve |
|---|---|
| A | D `{security_and_risk_mindset:0.95, attention_to_detail:0.7, problem_solving:0.6}`; C `{cybersecurity:0.95, blockchain-web3:0.75}` |
| B | D `{interactive_experience_focus:0.9, creative_expression:0.8, design_thinking:0.7}`; C `{mobile-game-development:0.9, ui-ux-product-design:0.85, software-development:0.7}` |
| C | D `{technical_curiosity:0.95, logical_thinking:0.8, systems_and_infrastructure:0.75}`; C `{systems-os-engineering:0.95, robotics-iot:0.7, ai-ml:0.65}` |
| D | D `{analytical_thinking:0.85, problem_solving:0.9, quantitative_and_pattern:0.7}`; C `{data-science-analytics:0.85, cloud-devops:0.75, ai-ml:0.75}` |

**Prior-knowledge check:** Pass. No option requires familiarity with a security term or technology.

#### Q_C11

**Current wording:** “Fast-forward four years: which news headline about a project you helped build would make you feel most proud?”  
**Current context:** “Think about the kind of real-world impact you would love to have.”

**Proposed wording:** Imagine a project you helped with is featured in a community news story. Which result would make you proudest?

**Proposed options:**
- **A:** “Small farm sensors notice when soil is dry and turn on watering, helping growers use water carefully.”
- **B:** “A welcoming app helps people build a healthy habit at their own pace.”
- **C:** “A shared record helps a community check that important documents have not been changed.”
- **D:** “A service that keeps learning tools quick and reliable on affordable devices reaches more people.”

**Why this is better:** The headlines focus on human outcomes and keep hands-on devices, user experience, trusted records, and dependable services balanced without specialist terminology.

**Metadata to preserve:** Primary `aspiration`; secondary `interest`. `T-D={physical_and_spatial, design_thinking, security_and_risk_mindset, systems_and_infrastructure, technical_curiosity}`; `T-C={robotics-iot, data-science-analytics, ui-ux-product-design, software-development, mobile-game-development, blockchain-web3, cybersecurity, systems-os-engineering, cloud-devops, ai-ml}`.

| Option | Existing mapping to preserve |
|---|---|
| A | D `{physical_and_spatial:0.95, systems_and_infrastructure:0.75, problem_solving:0.7}`; C `{robotics-iot:0.95, data-science-analytics:0.55}` |
| B | D `{design_thinking:0.9, interactive_experience_focus:0.9, creative_expression:0.65}`; C `{ui-ux-product-design:0.85, software-development:0.8, mobile-game-development:0.75}` |
| C | D `{security_and_risk_mindset:0.95, logical_thinking:0.8, attention_to_detail:0.75}`; C `{blockchain-web3:0.9, cybersecurity:0.85}` |
| D | D `{systems_and_infrastructure:0.9, technical_curiosity:0.85, analytical_thinking:0.75}`; C `{systems-os-engineering:0.95, cloud-devops:0.75, ai-ml:0.55}` |

**Prior-knowledge check:** Pass. The options describe outcomes in familiar language; the sensor example explains its purpose without naming a specialist term.

#### Q_C12

**Current wording:** “Imagine joining a 6-person team creating a brand-new product from scratch. Which role sounds most like the 'future you'?”  
**Current context:** “Pick the teammate role you would grow into most happily.”

**Proposed wording:** A small team is planning a new digital product. Which kind of contribution would you most enjoy growing into?

**Proposed options:**
- **A:** Find patterns in information and use them to make helpful suggestions.
- **B:** Shape clear, welcoming screens and interactions for the people using the product.
- **C:** Connect different parts of a service so it works smoothly as more people use it.
- **D:** Help keep people's information safe or create useful devices that respond to what is happening around them.

**Why this is better:** It describes responsibilities rather than asking students to identify a job title, and keeps each contribution understandable without technology vocabulary.

**Metadata to preserve:** Primary `aspiration`; secondary `motivation`. `T-D={analytical_thinking, quantitative_and_pattern, creative_expression, design_thinking, systems_and_infrastructure, security_and_risk_mindset, physical_and_spatial}`; `T-C={ai-ml, data-science-analytics, ui-ux-product-design, mobile-game-development, cloud-devops, systems-os-engineering, software-development, cybersecurity, robotics-iot, blockchain-web3}`.

| Option | Existing mapping to preserve |
|---|---|
| A | D `{analytical_thinking:0.9, quantitative_and_pattern:0.9, technical_curiosity:0.75}`; C `{ai-ml:0.9, data-science-analytics:0.9}` |
| B | D `{creative_expression:0.9, design_thinking:0.9, interactive_experience_focus:0.9}`; C `{ui-ux-product-design:0.9, mobile-game-development:0.9}` |
| C | D `{systems_and_infrastructure:0.9, logical_thinking:0.85, problem_solving:0.8}`; C `{cloud-devops:0.85, systems-os-engineering:0.85, software-development:0.75}` |
| D | D `{security_and_risk_mindset:0.85, physical_and_spatial:0.8, attention_to_detail:0.75}`; C `{cybersecurity:0.8, robotics-iot:0.8, blockchain-web3:0.7}` |

**Prior-knowledge check:** Pass. Each option can be understood from its described activity; students choose a contribution rather than demonstrate technical knowledge.

#### Q_C13

**Current wording:** “Starting-point check (every starting point is welcome!): which of these everyday ideas already feels somewhat familiar from daily life?”  
**Current context:** “This only helps understand what you have seen before—never having explored any of these does not count against any career.”

**Proposed wording:** Starting-point check: Which of these everyday experiences, if any, have you come across before? Choosing “none yet” is equally welcome.

**Proposed options:**
- **A:** Sketching a screen layout, choosing colors, or noticing why a menu is easy or frustrating to use.
- **B:** Looking at numbers in a table or chart and noticing that an average can hide differences.
- **C:** Using a second sign-in step, noticing a suspicious link, or hearing about records that several people can check.
- **D:** None of these are familiar yet; I am beginning from a fresh starting point.

**Why this is better:** It makes the neutral purpose explicit, uses “if any,” and keeps the no-experience answer dignified and equally valid.

**Metadata to preserve:** Primary `existing_knowledge`; no secondary category. `T-D={design_thinking, quantitative_and_pattern, security_and_risk_mindset, technical_curiosity}`; `T-C={ui-ux-product-design, mobile-game-development, data-science-analytics, ai-ml, cybersecurity, blockchain-web3, software-development, cloud-devops, robotics-iot, systems-os-engineering}`.

| Option | Existing mapping to preserve |
|---|---|
| A | D `{design_thinking:0.55, creative_expression:0.5, interactive_experience_focus:0.45}`; C `{ui-ux-product-design:0.5, mobile-game-development:0.4}` |
| B | D `{quantitative_and_pattern:0.55, analytical_thinking:0.5, attention_to_detail:0.4}`; C `{data-science-analytics:0.5, ai-ml:0.4}` |
| C | D `{security_and_risk_mindset:0.55, attention_to_detail:0.45, logical_thinking:0.4}`; C `{cybersecurity:0.5, blockchain-web3:0.45}` |
| D | D `{technical_curiosity:0.4}`; C `—` |

**Prior-knowledge check:** Pass, with a sensitivity note. This item intentionally asks about past exposure, but has no right answer, no minimum familiarity, and no effect on suitability or confidence. Retain the fresh-start option.

#### Q_C14

**Current wording:** “Second starting-point check: have you ever casually tinkered with any of these behind-the-scenes activities (even without coding)?”  
**Current context:** “Again, choosing 'none yet' is completely normal and keeps every career open.”

**Proposed wording:** Another starting-point check: Have you ever tried or observed any of these activities, even casually? “Not yet” is a complete answer.

**Proposed options:**
- **A:** Putting together a small kit, handling simple electronics, or using a home sensor.
- **B:** Setting a phone shortcut for a repeated task, making a spreadsheet update automatically, or writing a reusable rule for a game level.
- **C:** Trying a chat or image-making tool and noticing how changing the example changes its response.
- **D:** None of these yet; I would be exploring from the beginning.

**Why this is better:** It avoids implying that tinkering is expected, and explicitly treats observation or no experience as valid.

**Metadata to preserve:** Primary `existing_knowledge`; no secondary category. `T-D={physical_and_spatial, logical_thinking, systems_and_infrastructure, technical_curiosity}`; `T-C={robotics-iot, systems-os-engineering, software-development, cloud-devops, mobile-game-development, ai-ml, data-science-analytics, cybersecurity, blockchain-web3, ui-ux-product-design}`.

| Option | Existing mapping to preserve |
|---|---|
| A | D `{physical_and_spatial:0.55, technical_curiosity:0.5, problem_solving:0.45}`; C `{robotics-iot:0.55, systems-os-engineering:0.35}` |
| B | D `{logical_thinking:0.55, systems_and_infrastructure:0.45, problem_solving:0.45}`; C `{software-development:0.45, cloud-devops:0.45, mobile-game-development:0.4}` |
| C | D `{technical_curiosity:0.5, analytical_thinking:0.45, quantitative_and_pattern:0.4}`; C `{ai-ml:0.5, data-science-analytics:0.35}` |
| D | D `{technical_curiosity:0.4}`; C `—` |

**Prior-knowledge check:** Pass, with a sensitivity note. It remains a neutral self-report of exposure; the student is not asked to operate or explain a tool.

### Adaptive alternatives: Q_A01–Q_A16

These drafts are more technology-oriented and career-specific than the common
questions. Each term is accompanied by a plain-language clue where needed.
Terms appear only where they fit the existing choice's meaning and mapping.

#### Q_A01

**Current wording:** “A city delivery service wants fewer late packages. Which way of helping them appeals to your brain more?”  
**Current context:** “Notice whether you prefer training future predictions or proving past root causes.”

**Proposed wording:** A delivery service wants to reduce late packages. Which part of improving its service would you most enjoy working on?

**Proposed options:**
- **A:** Use past routes and weather to predict delays with machine learning (software that learns patterns from examples).
- **B:** Compare delivery records by time and location to see when delays happen most.
- **C:** Keep the live dispatch service and its cloud infrastructure (online computers and services that help run it) dependable.
- **D:** Make route alerts clear enough for a driver to understand quickly and safely.

**Why this is better:** Each answer describes a distinct contribution and briefly explains machine learning and cloud infrastructure rather than testing those terms.

**Metadata to preserve:** Primary `reasoning`; secondary `interest`. `T-D={quantitative_and_pattern, analytical_thinking, systems_and_infrastructure, design_thinking}`; `T-C={ai-ml, data-science-analytics, cloud-devops, software-development, ui-ux-product-design}`.

| Option | Existing mapping to preserve |
|---|---|
| A | D `{quantitative_and_pattern:0.85, technical_curiosity:0.8, analytical_thinking:0.75}`; C `{ai-ml:0.95, data-science-analytics:0.45}` |
| B | D `{analytical_thinking:0.95, attention_to_detail:0.8, quantitative_and_pattern:0.8}`; C `{data-science-analytics:0.95, ai-ml:0.4}` |
| C | D `{systems_and_infrastructure:0.85, problem_solving:0.8, logical_thinking:0.75}`; C `{cloud-devops:0.8, software-development:0.8}` |
| D | D `{design_thinking:0.95, interactive_experience_focus:0.8, creative_expression:0.6}`; C `{ui-ux-product-design:0.9, mobile-game-development:0.45}` |

**Prior-knowledge check:** Pass. The technology terms are explained in place; choices are about preferred work, not technical ability.

#### Q_A02

**Current wording:** “Different builders focus on different layers of the same computer tool. Which layer pulls your curiosity strongest?”  
**Current context:** “Think about whether you prefer user-facing features or foundational mechanics underneath.”

**Proposed wording:** A service people use every day has visible features and less-visible parts that keep it working. Which area would you be most curious to explore?

**Proposed options:**
- **A:** Create useful app features and decide what information one app should request from another service through an API (a way for one app to ask another service for information).
- **B:** Explore the operating system (the basic software that manages a computer's memory, files, and open apps).
- **C:** Automate safe updates across cloud computers so people can keep using the service.
- **D:** Coordinate a robot's motors and sensors so it responds to the space around it.

**Why this is better:** It keeps the layer comparison and defines the API by what it does; the other options describe their work in context rather than relying on a student's tool knowledge.

**Metadata to preserve:** Primary `interest`; secondary `aspiration`. `T-D={interactive_experience_focus, technical_curiosity, systems_and_infrastructure, physical_and_spatial, logical_thinking}`; `T-C={software-development, systems-os-engineering, cloud-devops, robotics-iot}`.

| Option | Existing mapping to preserve |
|---|---|
| A | D `{interactive_experience_focus:0.85, problem_solving:0.8, design_thinking:0.7}`; C `{software-development:0.95, mobile-game-development:0.55}` |
| B | D `{technical_curiosity:0.95, systems_and_infrastructure:0.85, logical_thinking:0.85, attention_to_detail:0.75}`; C `{systems-os-engineering:0.95, software-development:0.35}` |
| C | D `{systems_and_infrastructure:0.95, problem_solving:0.75, attention_to_detail:0.7}`; C `{cloud-devops:0.95, systems-os-engineering:0.5}` |
| D | D `{physical_and_spatial:0.95, technical_curiosity:0.8, logical_thinking:0.7}`; C `{robotics-iot:0.95, systems-os-engineering:0.5}` |

**Prior-knowledge check:** Pass. The API is explained; students can choose an area of curiosity without knowing how to build it.

#### Q_A03

**Current wording:** “An online exam portal suddenly slows to a crawl and throws strange login errors ten minutes before a deadline. Where do you check first?”  
**Current context:** “Notice whether your mind assumes an attack, an overload, a core bug, or a data anomaly.”

**Proposed wording:** An online exam service becomes slow and some students cannot sign in shortly before a deadline. Which possibility would you want to investigate first?

**Proposed options:**
- **A:** Someone may be trying to overwhelm the sign-in page or use stolen passwords.
- **B:** The service may need more capacity, or its cloud infrastructure (online computers and services that help run it) may need to direct students to backups.
- **C:** An error in the program's instructions may be slowing requests; debugging means tracing a problem to its cause.
- **D:** Compare the current usage chart with earlier exam periods to see when and where the increase began.

**Why this is better:** It frames four plausible hypotheses without implying that one is correct, and explains both cloud infrastructure and debugging in everyday language.

**Metadata to preserve:** Primary `reasoning`; secondary `motivation`. `T-D={security_and_risk_mindset, systems_and_infrastructure, attention_to_detail, analytical_thinking}`; `T-C={cybersecurity, cloud-devops, systems-os-engineering, data-science-analytics}`.

| Option | Existing mapping to preserve |
|---|---|
| A | D `{security_and_risk_mindset:0.95, analytical_thinking:0.8, attention_to_detail:0.75}`; C `{cybersecurity:0.95, cloud-devops:0.4}` |
| B | D `{systems_and_infrastructure:0.95, problem_solving:0.85, logical_thinking:0.7}`; C `{cloud-devops:0.95, cybersecurity:0.35}` |
| C | D `{attention_to_detail:0.85, technical_curiosity:0.85, systems_and_infrastructure:0.75}`; C `{systems-os-engineering:0.95, software-development:0.55}` |
| D | D `{analytical_thinking:0.9, quantitative_and_pattern:0.85, attention_to_detail:0.7}`; C `{data-science-analytics:0.9, cloud-devops:0.5}` |

**Prior-knowledge check:** Pass. The unfamiliar terms are explained; students select a line of inquiry rather than diagnose the portal correctly.

#### Q_A04

**Current wording:** “You join a team creating a pocket language-learning app. Which side of crafting the experience excites you more?”  
**Current context:** “Both choices make products people love, in very different ways.”

**Proposed wording:** A team is creating a language-learning app. Which part of shaping the experience would you most enjoy?

**Proposed options:**
- **A:** Talk with learners and improve the UI/UX (how people experience an app's screens and interactions) so lessons feel clear and welcoming.
- **B:** Create playful controls, characters, sounds, and rewards that make practice enjoyable.
- **C:** Build app features that keep accounts and lesson progress in sync when someone changes devices.
- **D:** Explore whether a learning system could notice which words are difficult and adjust practice over time.

**Why this is better:** It distinguishes user-centered design, creative interaction, product engineering, and pattern-based personalization without presenting any as the “advanced” answer.

**Metadata to preserve:** Primary `interest`; secondary `motivation`. `T-D={design_thinking, creative_expression, interactive_experience_focus, problem_solving, quantitative_and_pattern}`; `T-C={ui-ux-product-design, mobile-game-development, software-development, ai-ml}`.

| Option | Existing mapping to preserve |
|---|---|
| A | D `{design_thinking:0.95, attention_to_detail:0.75, analytical_thinking:0.6}`; C `{ui-ux-product-design:0.95, mobile-game-development:0.35}` |
| B | D `{interactive_experience_focus:0.95, creative_expression:0.95, physical_and_spatial:0.5}`; C `{mobile-game-development:0.95, ui-ux-product-design:0.5}` |
| C | D `{problem_solving:0.85, logical_thinking:0.85, systems_and_infrastructure:0.6}`; C `{software-development:0.95, mobile-game-development:0.45}` |
| D | D `{quantitative_and_pattern:0.85, analytical_thinking:0.85, technical_curiosity:0.75}`; C `{ai-ml:0.9, data-science-analytics:0.65}` |

**Prior-knowledge check:** Pass. UI/UX and the adaptive behavior are described in plain language; no implementation knowledge is required.

#### Q_A05

**Current wording:** “A smart indoor greenhouse system stops watering herbs on schedule. Where does your troubleshooting instinct go first?”  
**Current context:** “Separate physical-world sensing from embedded chip internals and network links.”

**Proposed wording:** A greenhouse uses IoT (Internet of Things) devices—sensors and small units that share information and control watering. The watering no longer starts at its scheduled time. Which part would you be most interested in checking?

**Proposed options:**
- **A:** Check whether the soil sensor is in the right place and whether the water valve can move freely.
- **B:** Explore whether the small unit that controls watering missed a timer or got stuck.
- **C:** Check whether a lost connection stopped a remote screen from sending the watering instruction.
- **D:** Consider whether an unsafe password could let someone send unwanted instructions to the device.

**Why this is better:** It keeps the physical-device, controller, connectivity, and security distinctions while defining IoT and replacing other specialist jargon with observable possibilities.

**Metadata to preserve:** Primary `reasoning`; secondary `interest`. `T-D={physical_and_spatial, technical_curiosity, systems_and_infrastructure, security_and_risk_mindset, problem_solving}`; `T-C={robotics-iot, systems-os-engineering, cloud-devops, cybersecurity}`.

| Option | Existing mapping to preserve |
|---|---|
| A | D `{physical_and_spatial:0.95, problem_solving:0.85, attention_to_detail:0.65}`; C `{robotics-iot:0.95, systems-os-engineering:0.35}` |
| B | D `{technical_curiosity:0.9, logical_thinking:0.85, attention_to_detail:0.8}`; C `{systems-os-engineering:0.95, robotics-iot:0.55}` |
| C | D `{systems_and_infrastructure:0.9, problem_solving:0.8, logical_thinking:0.65}`; C `{cloud-devops:0.9, robotics-iot:0.5}` |
| D | D `{security_and_risk_mindset:0.95, attention_to_detail:0.75, analytical_thinking:0.7}`; C `{cybersecurity:0.95, robotics-iot:0.4}` |

**Prior-knowledge check:** Pass. The prompt defines IoT; each option describes a plausible check without requiring electronics or network experience.

#### Q_A06

**Current wording:** “A neighborhood club wants an online shared savings jar for group trips. Which design philosophy makes the most sense to you?”  
**Current context:** “Compare rigid, trustless shared rules against flexible, human-managed software.”

**Proposed wording:** A neighborhood club wants a shared online account for trip savings. Which approach would you feel most comfortable helping to shape?

**Proposed options:**
- **A:** Keep a shared record that makes changes visible to the group, so no one person can quietly alter the balance.
- **B:** Use a straightforward app with trusted organizers who can correct a mistake or help a member regain access.
- **C:** Look for ways someone might trick the group, access an account, or misuse the withdrawal process; encryption is a way to make private information unreadable to others.
- **D:** Make each confirmation screen and warning easy to understand before someone moves money.

**Why this is better:** It presents shared rules, human support, security, and understandable design as balanced product choices. It removes “trustless,” which can be confusing or sound judgmental.

**Metadata to preserve:** Primary `reasoning`; secondary `aspiration`. `T-D={logical_thinking, security_and_risk_mindset, problem_solving, design_thinking, attention_to_detail}`; `T-C={blockchain-web3, software-development, cybersecurity, ui-ux-product-design}`.

| Option | Existing mapping to preserve |
|---|---|
| A | D `{security_and_risk_mindset:0.9, logical_thinking:0.9, attention_to_detail:0.8}`; C `{blockchain-web3:0.95, software-development:0.35}` |
| B | D `{problem_solving:0.85, design_thinking:0.75, logical_thinking:0.75}`; C `{software-development:0.95, blockchain-web3:0.2}` |
| C | D `{security_and_risk_mindset:0.95, analytical_thinking:0.8, attention_to_detail:0.8}`; C `{cybersecurity:0.95, blockchain-web3:0.6}` |
| D | D `{design_thinking:0.95, interactive_experience_focus:0.8, attention_to_detail:0.7}`; C `{ui-ux-product-design:0.95, software-development:0.5}` |

**Prior-knowledge check:** Pass. Encryption is explained in plain language; the question asks about a preferred design approach, not the term or method.

#### Q_A07

**Current wording:** “If you built a career around digital trust and safety, which kind of problem would you rather spend years working on?”  
**Current context:** “Separate decentralized verification protocols from active cyber defense and core system hardening.”

**Proposed wording:** Imagine working on digital trust and safety. Which kind of challenge would you be most interested in exploring?

**Proposed options:**
- **A:** Design a shared ledger (a record book several people can check) so people can verify information without relying on one organization alone.
- **B:** Find ways to protect people and organizations from scam messages that try to get them to reveal account details.
- **C:** Improve the underlying software so certain types of errors or crashes are less likely.
- **D:** Study large collections of account or payment records to notice patterns that could signal fraud.

**Why this is better:** It makes each security-related path concrete, avoids unexplained protocol language, and frames the options as different interests rather than a test.

**Metadata to preserve:** Primary `aspiration`; secondary `interest`. `T-D={security_and_risk_mindset, logical_thinking, analytical_thinking, systems_and_infrastructure, quantitative_and_pattern}`; `T-C={blockchain-web3, cybersecurity, systems-os-engineering, data-science-analytics}`.

| Option | Existing mapping to preserve |
|---|---|
| A | D `{security_and_risk_mindset:0.85, logical_thinking:0.9, quantitative_and_pattern:0.7}`; C `{blockchain-web3:0.95, cybersecurity:0.35}` |
| B | D `{security_and_risk_mindset:0.95, analytical_thinking:0.85, technical_curiosity:0.75}`; C `{cybersecurity:0.95, blockchain-web3:0.3}` |
| C | D `{systems_and_infrastructure:0.9, attention_to_detail:0.85, technical_curiosity:0.85}`; C `{systems-os-engineering:0.95, cybersecurity:0.55}` |
| D | D `{quantitative_and_pattern:0.9, analytical_thinking:0.9, attention_to_detail:0.75}`; C `{data-science-analytics:0.9, ai-ml:0.65, cybersecurity:0.55}` |

**Prior-knowledge check:** Pass. The options explain the work in everyday terms; no attack, ledger, or fraud-analysis knowledge is needed.

#### Q_A08

**Current wording:** “Imagine having one quiet Sunday afternoon to build or explore a tiny passion project purely for fun. Which keeps you happily absorbed?”  
**Current context:** “Helps clarify what intrinsically energizes you when nobody is grading you.”

**Proposed wording:** You have a free afternoon for a small project chosen just for your own enjoyment. Which activity would you be most likely to spend time on?

**Proposed options:**
- **A:** Sketch a playful mobile game or redraw a confusing screen so it is easier to follow.
- **B:** Explore a public collection of music, travel, or sports information and look for an interesting pattern.
- **C:** Set up automation (a routine that repeats steps for you) to organize files or keep a home computer tidy.
- **D:** Try a small sensor or motor kit and see how it responds to light, sound, or movement.

**Why this is better:** It keeps the personal-project tone and balances creative, analytical, operational, and hands-on interests.

**Metadata to preserve:** Primary `motivation`; secondary `interest`. `T-D={creative_expression, analytical_thinking, systems_and_infrastructure, physical_and_spatial}`; `T-C={mobile-game-development, ui-ux-product-design, data-science-analytics, ai-ml, cloud-devops, systems-os-engineering, robotics-iot}`.

| Option | Existing mapping to preserve |
|---|---|
| A | D `{creative_expression:0.95, interactive_experience_focus:0.9, design_thinking:0.8}`; C `{mobile-game-development:0.9, ui-ux-product-design:0.9}` |
| B | D `{analytical_thinking:0.9, quantitative_and_pattern:0.9, technical_curiosity:0.7}`; C `{data-science-analytics:0.95, ai-ml:0.7}` |
| C | D `{systems_and_infrastructure:0.95, logical_thinking:0.75, problem_solving:0.75}`; C `{cloud-devops:0.9, systems-os-engineering:0.85}` |
| D | D `{physical_and_spatial:0.95, technical_curiosity:0.85, creative_expression:0.55}`; C `{robotics-iot:0.95, mobile-game-development:0.35}` |

**Prior-knowledge check:** Pass. UI/UX and automation are explained; neither app-design vocabulary nor electronics experience is necessary.

#### Q_A09

**Current wording:** “Numbers show up in technology in very different ways. Which kind of number puzzle sounds genuinely engaging—or do you prefer non-numeric focus?”  
**Current context:** “Helps separate quantitative AI/Data/Web3 niches from qualitative product and software work.”

**Proposed wording:** People use numbers in different kinds of technology work. Which activity sounds most interesting to you, including the option to focus less on numbers?

**Proposed options:**
- **A:** Use SQL (a language for finding information) to look up entries in a database (an organized collection), then compare the results in charts.
- **B:** Explore machine learning (software that learns patterns from examples) through handwriting recognition or predictions.
- **C:** Think about how shared online communities can make rules that encourage fair participation.
- **D:** Focus on conversations, clear design, or useful everyday features rather than number-heavy work.

**Why this is better:** It makes the range of preferences explicit, offers meaningful non-numeric work, and explains SQL and machine learning rather than assessing recall.

**Metadata to preserve:** Primary `interest`; secondary `reasoning`. `T-D={quantitative_and_pattern, analytical_thinking, logical_thinking, design_thinking, creative_expression}`; `T-C={data-science-analytics, ai-ml, blockchain-web3, ui-ux-product-design, software-development}`.

| Option | Existing mapping to preserve |
|---|---|
| A | D `{quantitative_and_pattern:0.9, analytical_thinking:0.9, attention_to_detail:0.7}`; C `{data-science-analytics:0.95, ai-ml:0.45}` |
| B | D `{quantitative_and_pattern:0.9, technical_curiosity:0.85, analytical_thinking:0.75}`; C `{ai-ml:0.95, data-science-analytics:0.55}` |
| C | D `{quantitative_and_pattern:0.8, security_and_risk_mindset:0.85, logical_thinking:0.85}`; C `{blockchain-web3:0.95, cybersecurity:0.45}` |
| D | D `{design_thinking:0.85, creative_expression:0.75, interactive_experience_focus:0.75}`; C `{ui-ux-product-design:0.9, software-development:0.7, mobile-game-development:0.65}` |

**Prior-knowledge check:** Pass. SQL, databases, and machine learning are explained by their purpose; option D makes a non-number preference equally acceptable.

#### Q_A10

**Current wording:** “Imagine visitors walking into a future-tech exhibit displaying a project you helped build. What are guests doing at your booth?”  
**Current context:** “Visualize the tangible outcome you feel proudest showing to friends and family.”

**Proposed wording:** At a community exhibit, visitors stop to try a project you helped create. What would you most like them to experience?

**Proposed options:**
- **A:** A small robot or connected sensor that responds to movement in the room.
- **B:** A game or app with controls that feel smooth and welcoming to different people.
- **C:** A simple challenge that shows how a security check can spot a suspicious or altered record.
- **D:** A live display that shows how cloud infrastructure (online computers and services that run apps) helps important services stay responsive.

**Why this is better:** It focuses on the visitor's experience and explains the purpose of connected devices, security checks, and cloud infrastructure.

**Metadata to preserve:** Primary `aspiration`; secondary `motivation`. `T-D={physical_and_spatial, interactive_experience_focus, security_and_risk_mindset, systems_and_infrastructure}`; `T-C={robotics-iot, mobile-game-development, ui-ux-product-design, cybersecurity, blockchain-web3, systems-os-engineering, cloud-devops}`.

| Option | Existing mapping to preserve |
|---|---|
| A | D `{physical_and_spatial:0.95, technical_curiosity:0.8, creative_expression:0.6}`; C `{robotics-iot:0.95, mobile-game-development:0.35}` |
| B | D `{interactive_experience_focus:0.95, design_thinking:0.85, creative_expression:0.85}`; C `{mobile-game-development:0.9, ui-ux-product-design:0.9}` |
| C | D `{security_and_risk_mindset:0.95, attention_to_detail:0.75, logical_thinking:0.7}`; C `{cybersecurity:0.9, blockchain-web3:0.85}` |
| D | D `{systems_and_infrastructure:0.95, technical_curiosity:0.85, analytical_thinking:0.65}`; C `{cloud-devops:0.9, systems-os-engineering:0.9}` |

**Prior-knowledge check:** Pass. Cloud infrastructure is explained; no student is asked to explain or operate a security or cloud system.

#### Q_A11

**Current wording:** “You are testing a friend's brand-new food-delivery app idea before launch day. Which sharp observation do you catch first?”  
**Current context:** “All four catches prevent real problems—notice which type jumps out at you immediately.”

**Proposed wording:** A friend is preparing to launch a food-delivery app and asks you to review it. What would you be most likely to notice first?

**Proposed options:**
- **A:** What happens if someone taps “Pay” twice, enters an unusual amount, or leaves out a delivery detail? This kind of investigation is often called debugging.
- **B:** Whether important allergy information is easy to find on the checkout screen.
- **C:** What the service will do if the restaurant's connection drops during a busy period.
- **D:** Whether the steps make sense—for example, confirming that food is available before charging the customer.

**Why this is better:** It uses familiar actions and presents edge-case testing, accessibility, service reliability, and step order as equally useful observations.

**Metadata to preserve:** Primary `reasoning`; secondary `existing_knowledge`. `T-D={attention_to_detail, design_thinking, systems_and_infrastructure, logical_thinking}`; `T-C={cybersecurity, blockchain-web3, ui-ux-product-design, cloud-devops, software-development}`.

| Option | Existing mapping to preserve |
|---|---|
| A | D `{attention_to_detail:0.95, security_and_risk_mindset:0.8, logical_thinking:0.75}`; C `{cybersecurity:0.85, blockchain-web3:0.75, software-development:0.65}` |
| B | D `{design_thinking:0.95, attention_to_detail:0.75, interactive_experience_focus:0.75}`; C `{ui-ux-product-design:0.95, mobile-game-development:0.45}` |
| C | D `{systems_and_infrastructure:0.95, problem_solving:0.8, security_and_risk_mindset:0.55}`; C `{cloud-devops:0.95, systems-os-engineering:0.6}` |
| D | D `{logical_thinking:0.95, problem_solving:0.8, attention_to_detail:0.75}`; C `{software-development:0.9, blockchain-web3:0.55}` |

**Prior-knowledge check:** Pass. “Debugging” is explained as investigating possible problems; the examples do not require programming.

#### Q_A12

**Current wording:** “Two years from now, what milestone in your tech learning journey would make you say 'yes—this is exactly why I chose this path'?”  
**Current context:** “Helps clarify long-term intrinsic motivation when multiple career scores are close.”

**Proposed wording:** Imagine looking back after two years of learning and projects. Which kind of progress would feel most rewarding?

**Proposed options:**
- **A:** Understanding how a feature connects from a screen down to the computer parts that help it run.
- **B:** Seeing many people use an app or game you helped bring to life.
- **C:** Finding a useful pattern or creating a machine-learning model (software that learns patterns from examples) to help people make sense of information.
- **D:** Helping keep an important service dependable and protected during a busy or difficult moment.

**Why this is better:** It replaces the “chosen this path” pressure with a forward-looking reflection on different kinds of meaningful progress.

**Metadata to preserve:** Primary `motivation`; secondary `aspiration`. `T-D={technical_curiosity, interactive_experience_focus, quantitative_and_pattern, security_and_risk_mindset}`; `T-C={systems-os-engineering, software-development, mobile-game-development, ai-ml, data-science-analytics, cybersecurity, cloud-devops}`.

| Option | Existing mapping to preserve |
|---|---|
| A | D `{technical_curiosity:0.95, systems_and_infrastructure:0.85, logical_thinking:0.75}`; C `{systems-os-engineering:0.95, robotics-iot:0.6}` |
| B | D `{interactive_experience_focus:0.95, creative_expression:0.8, design_thinking:0.75}`; C `{mobile-game-development:0.9, software-development:0.85, ui-ux-product-design:0.7}` |
| C | D `{quantitative_and_pattern:0.9, analytical_thinking:0.9, technical_curiosity:0.7}`; C `{ai-ml:0.9, data-science-analytics:0.9}` |
| D | D `{security_and_risk_mindset:0.85, systems_and_infrastructure:0.85, problem_solving:0.8}`; C `{cybersecurity:0.85, cloud-devops:0.85}` |

**Prior-knowledge check:** Pass. Machine learning is described as software that learns patterns from examples; students are not expected to build a model.

#### Q_A13

**Current wording:** “Optional background check: have any of these behind-the-scenes ideas ever crossed your path before—or are all of them brand new?”  
**Current context:** “Used strictly to calibrate beginner-friendly starting notes, never to lower career suitability.”

**Proposed wording:** Optional familiarity check: Before today, had you come across any of these ideas? “All new to me” is just as useful an answer.

**Proposed options:**
- **A:** Hearing that large websites use backup computers, or that a computer can slow down when it is handling many tasks.
- **B:** Hearing that a way of scrambling information can keep messages private, or that a shared record can show when a change was made.
- **C:** Seeing how a sensor can turn a change in temperature or movement into a signal for a device.
- **D:** These ideas are new to me, and I would like to explore them from the beginning.

**Why this is better:** It remains a self-report of prior exposure, not a recall quiz, and explicitly values a fresh start.

**Metadata to preserve:** Primary `existing_knowledge`; no secondary category. `T-D={systems_and_infrastructure, security_and_risk_mindset, physical_and_spatial, technical_curiosity}`; `T-C={cloud-devops, systems-os-engineering, cybersecurity, blockchain-web3, robotics-iot}`.

| Option | Existing mapping to preserve |
|---|---|
| A | D `{systems_and_infrastructure:0.55, technical_curiosity:0.45}`; C `{cloud-devops:0.5, systems-os-engineering:0.5}` |
| B | D `{security_and_risk_mindset:0.55, attention_to_detail:0.4}`; C `{cybersecurity:0.5, blockchain-web3:0.5}` |
| C | D `{physical_and_spatial:0.55, technical_curiosity:0.45}`; C `{robotics-iot:0.55}` |
| D | D `{technical_curiosity:0.4}`; C `—` |

**Prior-knowledge check:** Pass, with a sensitivity note. The examples describe exposure only; no definition, correct answer, or career penalty is attached.

#### Q_A14

**Current wording:** “Another quick familiarity check: have you casually explored any of these everyday digital concepts before?”  
**Current context:** “All options—including starting completely fresh—keep every career direction wide open.”

**Proposed wording:** Another optional familiarity check: Have you noticed or tried any of these everyday digital experiences? It is also fine if they are all new.

**Proposed options:**
- **A:** Noticing that a chart can make a pattern easier to see, or that a tool that creates text or images can respond differently to different examples.
- **B:** Noticing how spacing, color, or button placement can make an app feel easier or harder to use.
- **C:** Trying a simple way to break a task into smaller steps that can be reused or changed.
- **D:** None of these yet; I am exploring with fresh eyes.

**Why this is better:** It distinguishes familiarity from expertise and keeps a no-experience response equally welcome.

**Metadata to preserve:** Primary `existing_knowledge`; no secondary category. `T-D={analytical_thinking, design_thinking, logical_thinking, technical_curiosity}`; `T-C={ai-ml, data-science-analytics, ui-ux-product-design, mobile-game-development, software-development}`.

| Option | Existing mapping to preserve |
|---|---|
| A | D `{analytical_thinking:0.5, quantitative_and_pattern:0.45}`; C `{ai-ml:0.5, data-science-analytics:0.5}` |
| B | D `{design_thinking:0.55, interactive_experience_focus:0.45}`; C `{ui-ux-product-design:0.5, mobile-game-development:0.45}` |
| C | D `{logical_thinking:0.55, problem_solving:0.45}`; C `{software-development:0.55}` |
| D | D `{technical_curiosity:0.4}`; C `—` |

**Prior-knowledge check:** Pass, with a sensitivity note. The item asks what a student has noticed or tried, never what a tool means or how it works.

#### Q_A15

**Current wording:** “If you could spend a summer shadowing any real-world team for a month, which daily work environment sounds most exciting?”  
**Current context:** “Picture the atmosphere, teammates, and tools around you each morning.”

**Proposed wording:** You can spend a month learning alongside one technology team. Which team's day-to-day work would you most like to observe?

**Proposed options:**
- **A:** A product team deciding what app features would help people and improving them with user feedback.
- **B:** A cloud operations team (the people who help online services run reliably) using automation (repeatable steps for routine checks).
- **C:** A hands-on group building and testing devices that use sensors to respond to the physical world.
- **D:** A research team exploring information collected from real situations and discussing what its patterns can—and cannot—show.

**Why this is better:** It invites exploration rather than requiring a student to imagine already belonging in a role, and defines automation through a familiar example.

**Metadata to preserve:** Primary `aspiration`; secondary `interest`. `T-D={interactive_experience_focus, systems_and_infrastructure, physical_and_spatial, analytical_thinking}`; `T-C={software-development, ui-ux-product-design, cloud-devops, systems-os-engineering, robotics-iot, ai-ml, data-science-analytics}`.

| Option | Existing mapping to preserve |
|---|---|
| A | D `{interactive_experience_focus:0.9, design_thinking:0.8, problem_solving:0.75}`; C `{software-development:0.9, ui-ux-product-design:0.8}` |
| B | D `{systems_and_infrastructure:0.95, technical_curiosity:0.8, attention_to_detail:0.75}`; C `{cloud-devops:0.95, systems-os-engineering:0.85}` |
| C | D `{physical_and_spatial:0.95, technical_curiosity:0.85, problem_solving:0.75}`; C `{robotics-iot:0.95, systems-os-engineering:0.45}` |
| D | D `{analytical_thinking:0.95, quantitative_and_pattern:0.9, technical_curiosity:0.75}`; C `{ai-ml:0.9, data-science-analytics:0.9}` |

**Prior-knowledge check:** Pass. Automation is explained and sensors are described by their purpose; students choose a team to observe, not a tool they can operate.

#### Q_A16

**Current wording:** “A team project hits an unexpected roadblock two hours before a showcase. Which kind of troubleshooting role do you actually enjoy stepping into?”  
**Current context:** “Final clarification of problem-solving energy under realistic teamwork pressure.”

**Proposed wording:** A team project hits an unexpected problem shortly before a showcase. Which contribution would you most enjoy making?

**Proposed options:**
- **A:** Carefully trace what happened to find the small issue or missed detail; this kind of problem-finding is often called debugging.
- **B:** Simplify the screen or presentation so visitors can still understand and enjoy the project.
- **C:** Try practical equipment connections or a backup setup so the demonstration can continue.
- **D:** Review the steps and revise a confusing rule so the same problem is less likely next time.

**Why this is better:** It keeps the time-sensitive teamwork scenario but removes pressure-laden wording and makes each response a constructive contribution.

**Metadata to preserve:** Primary `motivation`; secondary `reasoning`. `T-D={problem_solving, attention_to_detail, creative_expression, physical_and_spatial, logical_thinking}`; `T-C={cybersecurity, systems-os-engineering, ui-ux-product-design, mobile-game-development, robotics-iot, cloud-devops, blockchain-web3, software-development}`.

| Option | Existing mapping to preserve |
|---|---|
| A | D `{attention_to_detail:0.95, security_and_risk_mindset:0.85, analytical_thinking:0.8}`; C `{cybersecurity:0.9, systems-os-engineering:0.85}` |
| B | D `{creative_expression:0.9, design_thinking:0.9, interactive_experience_focus:0.8}`; C `{ui-ux-product-design:0.9, mobile-game-development:0.85}` |
| C | D `{physical_and_spatial:0.85, systems_and_infrastructure:0.85, problem_solving:0.9}`; C `{robotics-iot:0.9, cloud-devops:0.8}` |
| D | D `{logical_thinking:0.95, problem_solving:0.85, attention_to_detail:0.75}`; C `{blockchain-web3:0.85, software-development:0.85}` |

**Prior-knowledge check:** Pass. “Debugging” is defined in place; all options describe useful actions that do not require technical experience.

## Validation checklist for this proposal

- [x] Review all 30 proposed prompts and option sets for clarity, realistic
  scenarios, balanced choices, and beginner accessibility.
- [x] Keep all 14 common questions free of specialist terminology; the common
  questions can be answered without coding or technology experience.
- [x] Keep technical terms in the adaptive alternatives, with plain-language
  explanations where needed and no assumption that a learner receives all 16.
- [x] Compare the proposed IDs, option IDs, evidence categories, question-level
  targets, and option-level mappings with the actual `data/questions.json`.
- [x] Retain the five evidence categories, 12 dimensions, 10 career families,
  30-question bank, and 14-common plus six-adaptive session structure.
- [ ] Obtain explicit approval before implementing any proposed wording in the
  question bank.
- [ ] After approval and any wording implementation, rerun the existing
  question-bank and scoring validations. No implementation or tests are part
  of this proposal revision.

## Existing mapping support and items to review

**Mapping audit completed against `data/questions.json` for this revision:**

- All 30 proposal question IDs match the configured question IDs.
- All 120 proposed option rows retain the four configured IDs, `A`–`D`.
- Primary and secondary evidence categories match for all 30 questions.
- `T-D` / `T-C` question-level dimension and career targets match for all
  30 questions.
- Every option-level `D` / `C` dimension-signal and career-affinity mapping in
  the proposal matches the corresponding configured option.
- The question-level target-career set covers all 10 configured career
  families.
- **Direct proposal-to-source mapping mismatches found: none.**

The wording changes do not propose new scoring signals. The terms API, SQL,
database, machine learning, encryption, cloud infrastructure, debugging,
automation, IoT, and UI/UX are context for technology-related work only.

The exact comparison does not mean every existing target list is an exhaustive
copy of every option-level mapping. The following are existing source-metadata
characteristics and remaining review points, not mismatches introduced by this
proposal:

1. **`Q_C13` and `Q_C14`:** Their `targetCareers` include career IDs that do not
   appear in any option's `careerAffinityHints` (for example, `Q_C13` has no
   direct option hint for software development, cloud/DevOps, robotics/IoT, or
   systems/OS; `Q_C14` has no direct hint for cybersecurity, blockchain/Web3,
   or UI/UX). This may be intentional for neutral `existing_knowledge` items.
   The proposed wording keeps them as baseline familiarity checks and does
   not imply that these answers recommend or rule out careers.
2. **Question-level targets versus option signals:** In the current bank, every
   question has at least one option-level dimension signal not listed in that
   question's `targetDimensions`. The proposal preserves both lists and every
   option signal. Confirm that `targetDimensions` identifies primary targets
   rather than exhaustively listing every dimension scored by an option.
3. **Option career hints versus question-level career targets:** Some
   option-level `careerAffinityHints` refer to careers not listed in that
   question's `targetCareers`. These mappings are preserved as-is. Confirm
   their intended distinction before any later metadata cleanup; this proposal
   does not change it.

These are source-metadata review notes, not findings that the current data is
incorrect. They should be resolved or accepted by the project owner before
implementation if the intended relationship between target lists and
option-level mappings is not already documented.

### Remaining wording and presentation cautions

- `Q_C13`, `Q_C14`, `Q_A13`, and `Q_A14` intentionally ask about previous
  exposure. Keep their “none yet” option equally visible and never treat these
  answers as correct/incorrect or as a career-suitability penalty.
- Some adaptive choices need a short parenthetical to explain a term. In a
  student interface, keep those explanations readable and avoid visually
  emphasizing the term-rich option as more advanced or desirable.
- The existing target-list differences above are not corrected by this
  wording-only proposal. Any decision to change those mappings requires a
  separate review and explicit approval.
