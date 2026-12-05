# Go-to-market strategy map

Visual summary of how Hardline gets discovered, installed and paid for.
Companion doc: [`search-demand.md`](./search-demand.md) (what demand looks
like and the keyword tiers). Both are living docs — update when evidence
changes.

**Positioning (the whole pitch in one line):** the 75 Hard tracker you buy
once. No subscription, no account, no data leaves the phone. English and
Spanish.

**Deliberately skipped:** TikTok and Instagram organic content, and YouTube
(owner call, Dec 2026). Demand is search-driven, so we buy intent instead
of riding the trend. One exception kept, because it feeds AI answers, not
"social": **Reddit** — the floor below.

The Reddit floor (~20 min/week): answer questions and
app-recommendation threads in r/75HARD as a real user. Mention Hardline
only when it honestly fits — what it costs, what it lacks, competitors
included. The community smells marketing from far away and bans it. The
point is to exist in the threads AI answers cite, not to advertise.

## Demand → surfaces → conversion

```mermaid
flowchart LR
    subgraph D["Where demand shows up"]
        AS["App Store search\n'75 hard' + variants"]
        G["Google\n'best 75 hard app'"]
        AI["AI answers\nChatGPT, Perplexity,\nAI Overviews"]
        R["Reddit\nr/75HARD app-rec threads"]
    end

    subgraph S["Owned + earned surfaces"]
        ASO["ASO listing\nkeywords, screenshots,\nratings"]
        L["Landing page\nserver-rendered,\nllms.txt, pricing.txt,\ncalculator, compare pages"]
        ASA["Apple Search Ads\nexact-match,\ncompetitor + Spanish terms"]
    end

    subgraph C["Funnel"]
        I["Install\n(free)"]
        T["10-day trial\nfull app"]
        P["One-time purchase"]
    end

    AS --> ASO --> I
    AS --> ASA --> I
    G --> L --> I
    AI --> L
    AI --> ASO
    R --> ASO
    R --> L
    I --> T --> P
```

Two different AI games, both played:

- **Cited** — our pages get quoted. We control this: answer blocks,
  `llms.txt`, `pricing.txt`, dated content, schema.
- **Recommended** — we make the shortlist for "what app tracks 75 hard".
  Needs third-party consensus: App Store ratings, Reddit. Owned
  content alone cannot buy this.

## Runway to the January window

The one date that matters: installs must be flowing by **Dec 26**. The
measured curve (worldwide Google Trends, 5-year average, Jan = 100 in
[`search-demand.md`](./search-demand.md)) says the heavy season runs
**Dec (90) → Mar (88)** with the summit Dec 26 – mid-January, and the
trough is October – November (43–53). January 2026 measured ~29 % below
January 2025 — the viral peak has passed; plan budget on the 5-year shape,
not the best year.

```mermaid
gantt
    title Dec 2026 → Mar 2027
    dateFormat YYYY-MM-DD
    axisFormat %b %d

    section Ship before peak
    ASO keywords + screenshots          :a1, 2026-12-04, 8d
    Landing page + llms.txt + calculator :a2, 2026-12-08, 12d

    section Heavy season (Dec 26 – Mar 15, measured)
    Apple Search Ads live                 :b1, 2026-12-26, 79d
    Reddit participation (continuous)     :b2, 2026-12-26, 38d

    section Read and decide
    ASA first read (CPA, trial conv.)     :c1, 2027-01-10, 5d
    Kill / scale decision                 :milestone, 2027-01-15, 0d
    Monthly AI prompt check               :c2, 2027-01-15, 7d
```

## Channels

| Channel            | Role                        | Cost            | Effort              |
| ------------------ | --------------------------- | --------------- | ------------------- |
| ASO                | every surface feeds it      | free            | one focused pass    |
| Landing + llms.txt | Google + AI answers         | ~free (hosting) | biggest build unit  |
| Apple Search Ads   | the only paid channel       | $20–30/day      | low, after keywords |
| r/75HARD           | AI corpus + direct installs | free            | 20 min/week floor   |
| AI-answer presence | cited → recommended         | free            | monthly check       |

## Money model and the one gate

**ASA = Apple Search Ads**: the ads shown inside App Store search results,
bought per keyword. Highest-intent channel there is — the searcher is
already in the store with a thumb on Install.

**Model (D13, decided Dec 2026): the app is free; a one-time
non-consumable unlock pays for sharing** — photo, milestone and grid
cards — and later, when it ships, duo challenges. Tracking is free
forever. Revenue math:

```
unlock price            set in App Store Connect ($9.99–$14.99 suggested)
Apple cut               30 % (15 % under the Small Business Program)
net revenue             price × 0.7 (or × 0.85)

install → unlock        u   (unknown — measure over a full cohort in January)
breakeven CPI           net × u
example $12.99, u = 15 %  → CPI ≤ $1.36
```

- Run ASA at $20–30/day exact-match; measure unlocks per install cohort —
  the paywall fires at the first share attempt, often days after install —
  not at an arbitrary trial deadline.

```mermaid
xychart-beta
    title "Max profitable ASA CPI by install→unlock conversion ($12.99 unlock, 30 % cut)"
    x-axis ["5%", "10%", "15%", "20%", "25%", "30%", "35%", "40%"]
    y-axis "Max CPI (USD)" 0 --> 4
    line [0.45, 0.91, 1.36, 1.82, 2.27, 2.73, 3.18, 3.64]
```

Every point on the line is `net × u`: the ad spend per install must stay
under it or the January cohort loses money. Example: at 15 % unlock
conversion and a $12.99 unlock, an install above ~$1.36 never pays back.

- **Gate:** if unlock revenue < ASA spend across a full January–February
  cohort (~500 installs), cut spend and lean on ASO + organic + AI
  surfaces. Do not scale a losing number into the March decay.
- Unlock price is an owner decision ($9.99–$14.99 suggested): the free
  app changes the anchor — the unlock competes against "one month of the
  official app" ($4.99), not against $39.99/year. The considerations
  below apply to whatever number ships.

  $19.99 vs $29.99, the considerations:

  - **Anchor**: the official app is $39.99/yr. $29.99 once still reads
    "cheaper than one year of the official app"; $19.99 leaves money on
    the table from buyers who would have paid $30.
  - **Apple's cut**: 30 %, or 15 % under the App Store Small Business
    Program (under $1 M/yr). Net: $13.99 vs $16.99 at $19.99, $20.99 vs
    $25.49 at $29.99.
  - **ASA headroom**: every net dollar raises the max-profitable-CPI line
    proportionally — $29.99 buys ~50 % more installs at the same trial
    conversion.
  - **Direction of change**: raising later is safe (a non-consumable
    purchase stays with existing buyers); cutting later reads as a fire
    sale. When unsure, start high.
  - **Reversibility**: App Store Connect changes the price without an app
    update, so January's measured conversion can correct it within days.

## KPIs

| Metric                      | Target / check                      |
| --------------------------- | ----------------------------------- |
| Installs in Dec 26 – Jan 15 | the season's main harvest           |
| Install → unlock conversion | measured per cohort, feeds the gate |
| ASA CPI vs gate             | kill / scale at Jan 15              |
| AI shortlist rate (monthly) | 10–15 prompts × 3–5 runs            |
| App Store rating            | honest reviews only, never fake     |

## Open owner decisions

1. Price point ($19.99 vs $29.99) — set in App Store Connect.
2. ASA daily budget for the peak window.
3. Landing domain — scanned Dec 2026, registry-verified: **free** —
   `hardline75.com`, `hardlinetracker.com`, `hardline.fit`; taken —
   `hardline.com`, `hardline.app`, `hardline.io`, `hardline.co`,
   `hardline.mx` (expires 2027-11-20). `hardline.es` was unverifiable from
   the CLI — check at a registrar. Buying (~$60/yr for the three) goes
   through the owner's registrar; `hardlinetracker.com` is the
   SEO-flavored candidate ("75 hard tracker" is the noun searchers use),
   `hardline75.com` the brand-flavored one. Anything containing the
   trademarked phrase "75 hard" is out: UDRP bait (44Seven Media owns it).

   Second scan (75-keyword space): `75hardtracker.com` free but
   **skipped — exact TM phrase**. Defensible and free:
   `75daychallenge.io` (descriptive English, ~$40/yr, worth it only as a
   keyword landing), `75soft.io` (community variant, only if a dedicated
   75 Soft landing gets built). Everything else — `75hardchallenge.*`,
   `hard75.*`, `seventyfivehard.com`, `75daychallenge.com`/`.app`,
   `75challenge.*`, `challenge75.com`, `75tracker.com`, `75day.app`,
   `75softchallenge.com`, `75soft.app`, `75medium.app` — taken.
   Final buy list: `hardline75.com`, `hardlinetracker.com`,
   `hardline.fit`, optional `75daychallenge.io`; ≤ $100/yr all in.

4. **Monetization model — decided Dec 2026, logged as D13**: the app is
   free; all sharing (photo, milestone, grid cards) sits behind a one-time
   unlock; duo challenges join the same unlock when a later plan ships
   them. The money model above already reflects it. Implementation plan:
   [`docs/plans/008-free-core-paid-sharing.md`](../plans/008-free-core-paid-sharing.md).
