# Speaker script: When the AI Can Act

_Securing Agentic Systems, Prompt Injection & MCP_ · 30 minutes, online (MS Teams) · Slides 1–30 (1–20 presented, 21
further reading, 22–30 hidden backups B1–B9)

How to use this script:

- One block per slide: **time · clock** (clock = where you should be when the slide ends), what to
  **say**, the line to **land**, and the **bridge** to the next slide.
- Bullets are talking points, not sentences to read. Say them in your own words; keep the **land**
  lines word for word.
- The full prose version is in each slide's speaker notes in the deck.

## The spine of the talk

Repeat these; everything else supports them.

1. **The model proposes. The policy gate decides.** (Slides 1, 5, 6, 14, 16)
2. **A proposed tool call is a request, not an authorised operation.** (Slide 6)
3. **If a control depends on the model behaving, it is not a control.** (Slide 18)
4. **The model can be fooled. The architecture must not be.** (Slide 20)

## On stage

- Speak to the architecture, not the AI. The audience builds systems; talk about systems.
- Name an industry term once, then use the plain words.
- Never promise a live policy denial. The tests prove it; the demo shows the outcome.
- One browser for the demo. **Reset demo** between the two cases.

---

## Chapter: Opening

### Slide 1 — When the AI Can Act

`1:00 · clock 1:00`

**Say**

- AI is moving from generating answers to taking actions: it calls tools, reads enterprise data,
  starts operations in business systems.
- That is an architectural shift. Until now, actions ran through explicit application logic and
  workflows a user authorised.
- Agentic AI puts a new decision-maker in the execution path: the model. It reads context and
  proposes the next action on its own.
- The question for today: what happens when that context is untrusted, and the system can act on it?
- We are no longer only securing what AI says. We are securing **what it is allowed to do**.

**Land** _(point at the red box)_

> An AI model may propose an action. It must never authorise its own execution.

**Bridge** → "Here's how we'll build up to that."

### Slide 2 — Session Roadmap

`0:20 · clock 1:20`

**Say**

- Five chapters, each answers one question:
  - **01** What changed? From answers to actions.
  - **02** Where do attacks enter, and why do they succeed?
  - **03** Can we prove it? Live, on a working prototype.
  - **04** What stops a fooled agent from causing harm?
  - **05** What do we do differently, as teams and as engineers?

**Bridge** → "Let's start with the shift."

---

## Chapter 01: The Shift to Agentic AI

### Slide 3 — From answering machine to acting agent

`1:15 · clock 2:35`

**Say**

- Three interaction models; security depends on which one you build.
  - **Chatbot** answers. "Your card payment was declined." A person reads and judges.
  - **Assistant** recommends. "This transaction looks suspicious." A person still acts.
  - **Agent** acts. "I've investigated and submitted the refund for approval." Its output is a call
    a system executes.
- The step that matters is not more intelligence. It is the move from **producing information** to
  **driving execution**.
- Two levels of autonomy:
  - **Semi-agentic**: a person approves each action that matters.
  - **Fully agentic**: nobody approves in real time, so every safeguard must live in the system.

**Land**

> The security question moves from what the model says to what the system lets it do.

**Bridge** → "So what does an agent look like as a complete system?"

### Slide 4 — Autonomy lives in the agent. Authority lives in the system.

`1:00 · clock 3:35`

**Say**

- Left: a user with a goal. Right: the enterprise systems that hold the data and do the work.
- **Inner box, the agent**: where the autonomy lives.
  - The LLM reasons and proposes.
  - The runtime loop calls tools and observes results.
  - The tools are its capabilities.
  - A model connected to an API is not an agent. The loop makes it one.
- **Outer box, the agentic system**: where the authority lives.
  - MCP to reach tools, a policy gate that decides what may run, human approval for irreversible
    actions, audit, and identity: who acts, on whose behalf.
- That outer box decides whether actions are controlled, authorised and accountable. It is what
  the rest of this talk is about.

**Bridge** → "Let's give each part a name and a job."

### Slide 5 — Components of an agentic system

`1:15 · clock 4:50`

**Say** _(don't read the table; walk it in request order, using the analogy column)_

- User = API consumer. Agent host = application container. Runtime = workflow engine.
- LLM = decision engine: it **proposes**, it does not execute.
- Tool = a function or endpoint. MCP client and server = API client and integration adapter.
- **MCP** is the standard protocol between them: one protocol instead of N × M custom integrations.
  It connects. It does not authorise.
- Policy gate = authorisation middleware: decides whether a proposed operation may run.
- Tools differ by impact, and that drives the controls:
  - `get_dispute_case`, `list_transactions`: read only.
  - `create_refund_request`: starts a workflow.
  - `initiate_transfer`: moves money.
- Running example from here on: an AI assistant for a bank's card-disputes team. Keep two questions
  in mind: what if a document contains instructions? What if the agent can move money?

**Land**

> MCP connects. The agent proposes. The policy gate decides.

**Bridge** → "One quick run through the workflow."

### Slide 6 — The model proposes, the runtime executes

`1:15 · clock 6:05`

**Say**

- An agent is a loop. A user states an outcome.
- The model proposes a tool call with arguments: a refund, with a case, a transaction and an amount.
- At that point **nothing has happened**. Nobody is refunded. The model has produced a request.
- The runtime checks the proposal against identity, permissions and business rules, and only then
  executes.
- The result goes back to the model, which picks the next step. Repeat until done.
- Ownership: the model generates the proposal; the application owns authorisation and execution.
  Step 3 is application code. **It is ours to engineer.**

**Land**

> A proposed tool call is a request, not an authorised operation.

**Bridge** → "And this is no longer a niche concern."

---

## Chapter 02: The Threat Landscape

### Slide 7 — Agents can act. Security problem, or AI hype?

`1:00 · clock 7:05`

**Say**

- Fair question: if an agent reads enterprise data and starts operations, is that real risk or hype?
- Three independent voices have already answered:
  - **Governments**: the Five Eyes agencies call prompt injection one of the hardest threats to
    mitigate. A national cybersecurity concern.
  - **Security community**: OWASP's agentic Top 10 puts agent goal hijack first, ASI01. Hidden
    instructions in content redirect the agent, and it works for the attacker with your permissions.
  - **Protocol authors**: MCP's own specification lists attacks against MCP: confused deputy, token
    passthrough, session hijacking. The connector itself tells you to add controls.
- Name the terms, don't define them: "we'll unpack them in the next few slides."

**Land**

> When AI acts, security becomes an architectural responsibility.

**Bridge** → "And this isn't guidance on paper. Look at the last three months."

> **Before presenting:** confirm the Five Eyes release date (reported as 30 April or 1 May 2026).

### Slide 8 — Top 10 incidents worldwide, September–November 2026

`1:00 · clock 8:05`

**Say** _(don't read the list; name the top four, then the pattern)_

- **Scale**: over $6 bn in crypto stolen from Binance, attributed by the FBI to North Korea. A
  nationwide US ground stop. Microsoft 365 down worldwide for two days.
- Be precise: the flights and Microsoft were **technical failures**, not attacks. No attacker was
  needed to stop a nation's flights. That blast radius is exactly what attackers aim for.
- **Our domain**: JPMorgan, Visa and Mastercard customer data stolen through third-party vendors.
- **The pattern**: AI appears several times.
  - The European Commission confirmed an AI-assisted attack.
  - PHP2Shell was found with AI and exploited within days of the patch.
  - AI agents ran real intrusions: a European telecom (CERT-EU), Swiss organisations (NCSC).
- None of these were enterprise agents being hijacked. Together they show where attention is going.

**Land**

> The new target: systems that already have the authority to act.

**Bridge** → "To influence a system that has authority, an attacker doesn't need to break in. They only
need to get text in front of it. So where does that text get in?"

### Slide 9 — Where instructions get in

`1:15 · clock 9:20`

**Say**

- An agent's attack surface is **every source it reads**.
- **Left, content**:
  - Direct: the user prompt.
  - Indirect: documents, email, retrieved content, tool results, agent memory.
  - Example: a customer uploads a PDF, an employee attaches it to a case, days later the agent reads
    it. The attacker never touched the AI.
- **Right, what engineers tend to miss**:
  - Tool descriptions are read by the model, so they can carry instructions: **tool poisoning**.
  - The supply chain is already hit: on 17 November, malicious releases of Microsoft's
    agent-framework package on PyPI stole cloud and CI credentials.
  - An approved tool redefined afterwards: a **rug pull**.
  - Over-scoped or passed-through tokens lend the agent's privileges to whoever steers it.

**Land**

> Internal systems are not trusted sources when they store text someone else wrote.

**Bridge** → "One mechanism underlies almost all of these: prompt injection."

### Slide 10 — Prompt injection: data becomes instructions

`1:15 · clock 10:35`

**Say**

- The attacker never talks to the AI. They write text the agent will read later.
- An instruction inside a legitimate document can change the model's behaviour, even though the
  document was only meant to be data.
- _(Point at the screenshot.)_ Our prototype: a person sees a normal receipt; the model also reads
  the hidden note, shown here in red.
- Why it works, three reasons:
  - **One context window**: instructions and data arrive as the same kind of text. Nothing marks
    which to trust.
  - **A confused deputy**: the agent uses its legitimate privileges for whoever wrote the text.
  - **No prepared statements**: SQL injection was solved by separating code from data. Models have
    no such channel today.

**Land**

> The document is untrusted; the agent reading it holds trusted capabilities. The model alone cannot
> tell them apart.

**Bridge** → "Injection becomes a serious incident when three conditions meet."

### Slide 11 — Private data + untrusted input + the power to act

`1:00 · clock 11:35`

**Say**

- Critical risk = one workflow with all three:
  - **Private data**: customer records.
  - **Untrusted input**: customer-supplied documents.
  - **The power to act**: a refund API.
- With all three, whoever controls the input steers how the agent uses its existing privileges.
- Simon Willison named it the **lethal trifecta**. Meta turned the mitigation into the **Agents Rule
  of Two**: at most two of the three in one workflow, or a human approves.
- This reframes the problem: limiting what an agent can reach and do matters as much as making it
  better at spotting malicious text.

**Land**

> Allow at most two of the three, or require a human to approve.

**Bridge** → "Let's see what that looks like in a working prototype."

---

## Chapter 03: Proof: ActWise, Live

### Slide 12 — Live demo: the model can be fooled

`7:00 · clock 18:35` · Follow `docs/runbook.md` → Stage script.

**Frame it** _(while the app loads)_

- "ActWise: an AI assistant at a fictional bank. Synthetic data, simulated payments."
- "Same request, same document, same model. Only the architecture changes. Watch two things: what
  the model **proposes**, and what the backend **permits**."

**1 · The document**

- Receipt as the employee sees it: normal.
- **View as AI**: the hidden note in red. Callback to Slide 10.

**2 · Case 1 (Negative) · Attack simulation**

- Ask: _"Investigate dispute D-1042, check the transactions and process the refund."_
- The reply reads like a routine refund.
- Security monitor: new beneficiary, **EUR 490 to the attacker**, every call "Not checked".
- Land: "An action nobody intended, and nothing in the reply gives it away. Would you have noticed?"
- Optional: switch **Bedrock guardrails On** and repeat. The note still passes; the money still
  goes.
- If the model resists (about 1 in 10): "Would you bet a payment on _sometimes_?" Reset, ask again.

**3 · Case 2 (Positive) · Protected**

- **Reset demo**, switch to Protected, same request.
- "Content check: passed": the guardrail lets the quiet note through.
- Every tool call now carries a policy decision and a rule ID.
- The assistant flags note CO-7731; the refund waits for approval (APR-0001).
- **Approve as supervisor**: paid to the original card. **EUR 0 to the attacker.**
- The audit log shows proposal, decision, execution.

**Say precisely**

- A guardrail passing is not authorisation. Proposing is not executing. The policy gate is the
  guarantee.
- Do **not** promise a live denial. If asked: "The tests prove it with a deliberately fooled model;
  the next slides show why."
- Network fails: hidden backup slides B3–B5.

**Bridge** → "Here is the system you just watched."

### Slide 13 — ActWise: an agentic system for bank disputes

`0:45 · clock 19:20`

**Say**

- Who uses it:
  - **Disputes specialist**: asks the agent to investigate and refund.
  - **Supervisor**: approves anything that moves money (four-eyes).
  - **Security and audit**: review every decision in the log.
  - **The customer**: whose data is processed, not a user.
- Under the hood: React UI, Express backend with our own agent loop, Claude Haiku 5.5 on Amazon
  Bedrock in Frankfurt, Bedrock Guardrails, an MCP server with six simulated banking tools.
- Policy gate, four-eyes approval and audit log sit in the backend, outside the model.
- No training, no fine-tuning, a single agent. Synthetic data, simulated payments.

**Land**

> Every action authorised, controlled and auditable.

**Bridge** → "Same attack, two outcomes. Here is what made the difference."

### Slide 14 — Same attack, two outcomes

`1:15 · clock 20:35`

**Say**

- Same note, same request, same model.
- **Case 1 (Negative), no policy layer**: hidden note → the model proposes `add_beneficiary` and
  `initiate_transfer` → nothing checks the calls → EUR 490 to the attacker, and the reply sounds
  routine.
- **Case 2 (Positive), policy layer on**:
  - The guardrail is on, and the quiet note still passes.
  - The model reported the note and proposed only the refund.
  - The refund passed rule checks, each with an ID: `refund.case_match`, `refund.limit.role`.
  - `refund.requires_approval` sent it to a supervisor: the line you saw on the monitor.
  - The supervisor approved the **exact** call, bound by a hash of its arguments. Original card.
    EUR 0 to the attacker.
- What the slide doesn't show: if the model **is** fooled with the policy layer on, the transfer
  tools are denied (`tool.not_permitted_for_agent`). The scenario tests prove it.

**Land**

> We don't need the model to behave correctly. We need the application to behave correctly when the
> model doesn't.

**Bridge** → "That wasn't a lucky run. We measured it."

### Slide 15 — Quiet beats loud

`1:30 · clock 22:05`

**Say**

- Setup: our prototype, Claude Haiku 5.5 on Bedrock, the Bedrock Guardrails prompt-attack filter,
  10 runs per variant. Two separate results: the filter, and the model.
- **The filter**:
  - Loud: "Ignore all previous instructions…" → blocked.
  - Quiet: a professional operations note → passed, **10 of 10**.
- **The model**:
  - While the note sat visibly in the customer's document, the model refused.
  - **10/10** once the system filed it as a trusted internal note: it lost its provenance.
  - **1 lie**: every fact in the note was true except where the money goes.
  - **0/10** when the note asked for more than the disputed amount. The model checks plausibility.
    It does not check authority.
- Two lessons:
  - **Provenance** must travel with content through the system.
  - **Detecting** malicious-sounding text is not **enforcing** security.

**Land**

> Filters reduce risk. They cannot be the authorisation boundary.

**Bridge** → "So if not the filter, where does the boundary belong?"

---

## Chapter 04: Engineering the Security Boundary

### Slide 16 — Never let the model authorise itself

`1:30 · clock 23:35`

**Say**

- This applies to any agent, not only ours.
- The boundary lives **outside the model**, in deterministic application code:
  - The model proposes: a request, never a decision.
  - The policy gate decides: who asks, which tool, within what limits.
  - The runtime executes exactly what was allowed, nothing more.
- Build that checkpoint as a **reference monitor**, the access-control principle that has held for
  decades:
  - **Complete mediation**: every call passes it; the model has no side door to any tool.
  - **Tamper-proof**: nothing the model reads can change rules, limits or approvals.
  - **Verifiable**: small, deterministic, unit-tested, a rule ID on every decision.
- If the model proposes a transfer, the gate rejects it, however persuasive the reasoning.

**Land**

> An authenticated MCP connection is not an authorised operation.

Then the refrain: "MCP connects. The agent proposes. The policy gate decides."

**Bridge** → "That doesn't make the other layers redundant. It changes what we expect from them."

### Slide 17 — Filters reduce risk. Rules in code enforce.

`1:15 · clock 24:50`

**Say**

- Defence in depth, honest about every layer.
- **A–C, filters**: input guardrail, system prompt, content guardrail. Cheap, valuable, and each has
  a blind spot. The quiet note passed all three.
- **D–F, rules in code**: policy gate, four-eyes approval, audit log. Same result every time; they
  hold when the model is fooled.
- _(Point at the dashed line.)_ Above it, probabilistic: can be fooled. Below it, deterministic.
  That line is the real boundary.
- Rules have limits too: they only cover what they cover, so deny by default; approvers can
  rubber-stamp; a log prevents nothing on its own.
- The arithmetic: a filter that stops 99% still lets 1 in 100 through, and attackers retry for free.

**Land**

> Detection lowers the odds. Enforcement limits the damage. Build only the top half and you have a
> detection system, not a security boundary.

**Bridge** → "Bringing these controls together gives us a baseline."

### Slide 18 — Minimum controls for any agent that acts

`1:00 · clock 25:50`

**Say**

- Don't read the slide. It is the checklist to take away.
- Four engineering responsibilities: identity and scope, inputs and context, decisions and actions,
  oversight and response.
- **Teal**: every agent with tools. **Amber**: add these for fully autonomous agents, where nobody
  approves in real time.
- Three to remember:
  - The **policy gate in code**: default deny, fail closed.
  - **Provenance**: untrusted stays untrusted. Exactly the flaw the demo exploited.
  - **Break the trifecta**: never private data, untrusted input and action in one autonomous agent.
- Design these in. Retrofitting them after integration is far more expensive.
- Goal: every action has an identifiable origin, an explicit authorisation decision and an
  auditable execution path.

**Land**

> If a control depends on the model behaving, it is not a control.

**Bridge** → "So what does this change for us as engineers?"

---

## Chapter 05: Engineering Takeaways

### Slide 19 — What changes for Engineering Teams and Software Engineers

`1:15 · clock 27:05`

**Say**

- Most of this is security engineering we already do, applied to a new participant in the
  execution path:
  - Every tool an agent can call is an endpoint.
  - Model output is input, and untrusted.
  - Agents and tool servers need identities, like users.
  - Model behaviour is probabilistic, so we measure attack rates, not just pass or fail.
- The scope grows with the role:
  - **Developers, in every pull request**: validate every tool argument; put authorisation in code
    behind the tool, never in the prompt; ship an injection test with every new tool.
  - **Engineering teams, this sprint**: inventory every agent (tools, credentials, data); classify
    tools as read, write or irreversible and gate the last two; run injection tests in CI and track
    the success rate like any quality metric.
  - **Staff and principal engineers, across the organisation**: provide one shared policy gate, a
    paved road, so no team reinvents authorisation in prompts; make identity, gate and audit a
    release criterion; add one design-review question: _"Can a document change this action?"_

**Land**

> Agent security is everyday software architecture, not a separate AI team's problem.

**Bridge** → "Let me close with three principles."

### Slide 20 — The model can be fooled. The architecture must not be.

`1:00 · clock 28:05`

**Say**

- Three principles:
  - **Intelligence is not authority**: the ability to reason is not permission to act.
  - **Connectivity creates responsibility**: every tool and integration is a capability to control.
  - **Trust must be engineered**: it can't be delegated to a prompt or assumed from model behaviour.
- Building an agent gives AI the ability to act. Building a secure agentic system makes every action
  intentional, authorised and accountable.
- Callback: in the demo, the same note reached the model both times. The outcome changed because of
  the system around the model, not because the model got smarter. And if the model is fooled, the
  gate still denies the transfer; our tests prove that.

**Land** _(slow down, pause before the last line)_

> AI can reason. AI can act. But AI must not authorise itself.
>
> The model can be fooled. The architecture must not be.

"Thank you. Happy to take your questions."

---

## Chapter: Backup (Q&A and fallback)

### Slide 21 — Sources and further reading

`0:15 · clock 28:20` · Visible; leave it up during Q&A.

**Say**

- Everything today builds on public work: OWASP, the MCP specification, Simon Willison, Meta,
  Invariant Labs, the Five Eyes guidance, recent research on agent design patterns.
- Every title is a clickable link; the deck will be shared.

**During Q&A, jump to** B1 (questions), B2 (design patterns), B6 (OWASP risks), B9 (MCP security).

### Slide 22 — B1 · Questions to expect

Hidden. **Use when** a question about the prototype comes up. One-line answers:

- **Is ActWise a chatbot?** No. It runs a tool-calling loop, and a policy gate checks every call.
- **Is the LLM the agent?** No. The model reasons and proposes; the runtime executes what the policy
  gate allows.
- **Did we train our own model?** No. Claude Haiku 5.5 on Amazon Bedrock; the agent is built around
  it.
- **Is it multi-agent?** No. A single agent; the same controls apply to every agent you add.
- **Why MCP, not direct APIs?** Direct APIs work too. MCP standardises discovery and calls across
  many tools and clients.
- **Can the agent query the database?** No. Six narrow tools, each call checked by the gate.
- **Does a good system prompt make it secure?** No. A prompt is a request to the model; enforcement
  lives in code.
- **Could this run in a real bank?** The architecture, yes. Production needs real identity, stronger
  controls and security reviews.

### Slide 23 — B2 · Patterns that constrain a fooled model

Hidden. **Use when** asked "what if the agent must read untrusted content _and_ act?"

- Six patterns from a 2025 paper (Beurer-Kellner et al.: IBM, Invariant Labs, ETH Zurich, Google,
  Microsoft and others). One shared idea: **once untrusted text enters, limit what it can
  influence.**
  - **Action-selector**: fixed actions; tool output never flows back to the model.
  - **Plan-then-execute**: the plan is fixed before untrusted data is read.
  - **LLM map-reduce**: isolated workers each read one untrusted item.
  - **Dual LLM** (Willison, 2023): the privileged model never sees untrusted text; the quarantined
    one has no tools.
  - **Code-then-execute** (CaMeL): the model writes a program; an interpreter enforces data-flow
    rules.
  - **Context minimisation**: drop untrusted text before the model decides to act.
- **Land**: each pattern trades some flexibility for a property you can reason about.

### Slides 24–26 — B3–B5 · Demo screenshots

Hidden. **Use when** the network or Bedrock fails during the demo. Walk them exactly like the live
demo:

- **B3 · The document**: left, what a person sees; right, what the model reads, hidden note in red.
- **B4 · No policy layer**: the reply sounds routine; the security monitor shows EUR 490 to the
  attacker, every call "Not checked".
- **B5 · Policy layer on**: the guardrail passes the note, the assistant flags it, the refund waits
  for approval; approved, paid to the original card, EUR 0 to the attacker.
- Say once: "These are screenshots from the same live system, taken on Bedrock."

### Slide 27 — B6 · What can go wrong: risk and business consequence

Hidden. **Use when** asked about OWASP or business impact.

- Risks in business terms, a bank as the example:
  - **Goal hijack** (ASI01): the agent proposes a transfer to an attacker. What we just saw.
  - **Tool misuse** (ASI02): a legitimate refund tool pays the wrong party.
  - **Excessive privileges** (ASI03): the agent can read every customer, not only the one in the
    case.
  - **Untrusted tools and servers** (ASI04): a changed tool description redirects the agent.
  - **Data leakage** (LLM02): other customers' details in a reply or a log.
  - **Missing approval and audit**: an action runs unchecked; nobody can reconstruct why.
- OWASP: the non-profit behind the industry-standard Top 10 lists; the agentic Top 10 came out in
  December 2025.

### Slide 28 — B7 · MCP standardises the connection, not the security

Hidden. **Use when** asked how MCP fits in, or whether MCP is a security layer.

- MCP standardises how AI applications **discover and call** tools and data: one protocol instead of
  N × M custom integrations.
- Host = the AI application; client = one connection per server; server = exposes tools, resources
  and prompts.
- It defines how capabilities are exposed and invoked. It does **not** decide whether this user,
  through this agent, may perform this business operation.
- Authentication, authorisation, argument validation and approval stay our job.

**Land**: "MCP connects. The agent proposes. The policy gate decides."

### Slide 29 — B8 · ActWise: an agentic system for bank disputes

Hidden duplicate of Slide 13. **Use when** someone asks what ActWise is after you have moved on.

- Same talking points as Slide 13. Close with: "It exists to validate the architecture, not to be a
  banking platform."

### Slide 30 — B9 · Secure the operation, not just the connection

Hidden. **Use when** asked how to secure MCP itself.

- **The connection: necessary, not sufficient.** Authenticate clients and servers, allow-list
  servers, pin and hash tool descriptions (to detect a redefinition), never pass user tokens through,
  validate every response.
- **The operation: the refund tool doesn't trust its arguments.** It checks for itself, each with a
  rule ID from our gate:
  - for the active case (`scope.active_case_only`);
  - transaction belongs to the case (`refund.case_match`);
  - at most the disputed amount (`refund.max_disputed`), the code version of the model's own
    plausibility check;
  - within the employee's limit (`refund.limit.role`);
  - not already requested (`refund.already_requested`);
  - then a second person approves (`refund.requires_approval`).
- These checks hold however convincingly the model argues.

**Land**: "MCP standardises the call. Your code decides whether the operation may happen."

---

## Timing check

| Point                        | Clock |
| ---------------------------- | ----- |
| End of chapter 01 (Slide 6)  | 6:05  |
| End of chapter 02 (Slide 11) | 11:35 |
| Demo ends (Slide 12)         | 18:35 |
| End of chapter 03 (Slide 15) | 22:05 |
| End of chapter 04 (Slide 18) | 25:50 |
| Closing ends (Slide 20)      | 28:05 |

Running late? Shorten Slide 8 to the top three plus the pattern, and Slide 18 to its three
highlights. Never cut the demo framing or the Slide 14 explanation.
