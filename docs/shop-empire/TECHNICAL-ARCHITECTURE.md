# Shop Empire — Technical Architecture & Milestone Plan

Status: Playable procedural-city prototype with customer transactions, reputation, staff hiring and automated CI checks; production asset integration, branch ownership and full economy depth remain in progress.
Game title: Shop Empire
Target repository: MirzaWaseem-Baig/Playora (master)
Deployment: Manual only; no deployment is authorised by this plan.

## 1. Product definition

Shop Empire is a highly realistic 3D, single-player business simulation set in a modern international city. The player begins with one small rented convenience shop and grows into a multi-branch business owner by buying stock, setting prices, serving customers, hiring staff, acquiring properties, managing logistics and reinvesting profits.

Core design choices:
- Camera: switchable first-person and third-person.
- Primary play style: open-world exploration first, business management second. Exploration should reveal useful places, people and opportunities that support the long-term business goal.
- Time: day-based business simulation. A day has opening, operating and closing phases. Players can pause and advance simulation speed where appropriate; ending a day finalises accounting and advances the calendar.
- City map: persistent left-side map panel with player position, owned stores, available properties, suppliers, objectives and navigation markers.
- Current prototype persistence: versioned localStorage save, with no account or backend dependency. IndexedDB is the planned upgrade as the save model grows.
- Game is a standalone experience within Playora; existing games and homepage remain intact.

## 2. Existing repository constraints

The current application is React 19 + TypeScript + Vite. Phaser is already listed in package.json, but Shop Empire requires a dedicated 3D stack. Do not replace or remove Phaser because existing code may depend on it.

Recommended additions, after verifying compatible current versions at implementation time:
- three
- @types/three
- @react-three/fiber
- @react-three/drei
- @react-three/rapier
- zustand
- idb (or an equivalent small IndexedDB wrapper)

Use React Three Fiber for the scene, Three.js for rendering primitives/materials, Drei for common scene helpers, Rapier for collision/physics, Zustand for serialisable game state, and IndexedDB for saves.

Keep all Shop Empire code under src/games/shop-empire/. Integrate it into the existing game selection/view mechanism with the smallest possible change to src/App.tsx. Do not refactor the homepage as part of this work.

## 3. Proposed source layout

src/games/shop-empire/
- ShopEmpire.tsx — game entry point and lifecycle boundary
- components/ — HUD, left map, interaction prompt, day summary, management panels
- world/ — city scene, district chunks, player, camera controller, lighting
- systems/ — business day, economy, inventory, customers, properties, save manager
- data/ — product catalogue, suppliers, starter property, missions, tuning values
- store/ — Zustand store and actions
- types/ — domain types and save schema
- styles/ — isolated Shop Empire styles

public/assets/games/shop-empire/
- environment/
- buildings/
- interiors/
- vehicles/
- characters/
- products/
- ui/

Avoid global CSS changes where possible. Prefix styles with .shop-empire.

## 4. Runtime architecture

The game has five cooperating layers:

1. Presentation
   - React UI, HUD, minimap, management panels and interaction prompts.
2. 3D world
   - R3F canvas, loaded district, player controller, camera, collision world and interactable objects.
3. Simulation domain
   - Business day, customer demand, sales, inventory, payroll, rent, utilities and mission evaluation.
4. State
   - Current prototype uses local React state inside ShopEmpire.tsx. A domain store and isolated simulation actions remain a planned refactor as systems expand.
5. Persistence
   - Current prototype stores a versioned save snapshot in localStorage. IndexedDB and a dedicated SaveManager remain planned upgrades; no cloud save or backend is currently used.

Keep simulation logic independent of React components and Three.js. This makes economy calculations deterministic and testable without rendering the 3D scene.

## 5. Main domain models

Use explicit TypeScript types and stable IDs.

- Player: position, facing, current camera mode, wallet balance, bank balance.
- Business: id, type, name, propertyId, status, opening hours, reputation, cash balance.
- Property: id, districtId, location, floorArea, condition, rent, purchasePrice, ownership/lease status, footTraffic and demand modifiers.
- Product: id, name, category, wholesaleCost, retailPrice, stock, capacity, demand, supplierId.
- Supplier: id, catalogue, price modifiers, delivery lead time and reliability.
- Employee: id, role, wage, skill, experience, satisfaction, assignedBusinessId.
- Vehicle: id, type, condition, fuel, ownership and assignment.
- Customer: runtime agent with budget, shopping list/preferences and patience. Do not persist every transient customer.
- Mission: id, objective, progress, reward and completion state.
- BusinessDay: date/day number, opening state, sales ledger, expenses ledger and closing summary.
- SaveGame: schemaVersion, saveId, timestamp, player, businesses, properties, employees, vehicles, missions, calendar and economy state.

Use integer minor currency units (for example cents) for all money calculations to avoid floating-point rounding errors.

## 6. Business-day simulation

A business day is the main progression unit.

Suggested sequence:
1. Morning preparation: review stock, prices, staffing and deliveries.
2. Open: customers arrive according to district traffic, product demand, store reputation and prices.
3. Operating period: customers browse, select products, queue, pay and leave; inventory and revenue update.
4. Closing: store closes, unsold stock remains, expenses are accrued and the daily report is produced.
5. Advance day: apply supplier deliveries, recurring rent/payroll/utilities, demand changes and mission checks.

Simulation must be deterministic from a saved seed and explicit inputs where possible. Use a central simulation tick or scheduled business events, not one independent timer per customer. Pausing or changing speed must not corrupt accounting.

Revenue is not profit. Daily profit is calculated from sales minus cost of goods sold and operating expenses. Track cash flow separately from profit.

## 7. Camera, movement and interaction

- Provide first-person and third-person modes with a clear toggle.
- Keep the player controller independent of camera mode.
- Use Rapier for ground collision, walls, shop fixtures and basic vehicle collisions.
- Use contextual interaction prompts for shop doors, shelves, checkout, supplier desk, property signs and management terminals.
- In the first milestone, walking and interaction are in scope; vehicle driving is deliberately deferred.
- Support keyboard/mouse first, with a touch-control layer planned after desktop controls are stable.

## 8. City map and world streaming

The first map is a compact, handcrafted commercial neighbourhood, not a full city.

Map panel remains on the left and can be collapsed. It shows:
- player location and facing direction
- starter shop
- wholesale supplier
- property opportunities
- mission/objective markers
- visited/known locations

Represent map locations with stable world coordinates and a shared transform so map markers match the 3D scene. Start with one loaded district. Later districts can be streamed or loaded by proximity; do not build an enormous world before the core loop works.

## 9. Economy and business rules

Initial product catalogue: approximately 20–30 everyday grocery products.
Initial suppliers: two wholesalers with different prices, catalogues and delivery times.
Initial store: one rented convenience shop.

Core loop:
wholesale order -> delivery -> stockroom/shelf -> customer demand -> checkout sale -> ledger -> daily close -> reinvestment.

Every product should have a wholesale cost, retail price, stock count, capacity, demand and supplier. Store systems should support reorder quantities, price changes, promotions and stockouts.

Property selection should consider rent/purchase cost, floor area, condition, district foot traffic, local demand and nearby competition. Property purchase/lease should unlock a business location; it should not simply grant a free branch.

Employees are assigned roles and wages. The first playable version only needs a cashier and stocker; richer skills, morale and manager delegation can follow.

## 10. Performance, visual quality and accessibility

Target a convincing realistic look without assuming desktop gaming hardware:
- Use optimised GLB/GLTF assets, compressed textures and sensible polygon budgets.
- Use baked lighting where practical; limit real-time shadow casters and reflection cost.
- Use instancing for repeated shelves, products, street furniture and buildings.
- Use LODs and distance culling for city objects.
- Keep the initial district compact and avoid rendering hidden interiors.
- Provide quality presets and a reduced-effects mode.
- Handle WebGL context loss and unsupported devices gracefully.
- Avoid loading the 3D engine until the player opens Shop Empire.
- Keep all game styles scoped so Playora theme changes and other games remain unaffected.

Highly realistic visuals depend on quality source assets. Use original or properly licensed assets; do not assume generated placeholders are production-ready.

## 11. Save strategy

Current prototype uses localStorage and automatically saves player position, camera, day, cash, inventory, daily sales, reputation and staff. Upgrade to IndexedDB through a small wrapper before adding larger property, employee and multi-branch records. Save at explicit checkpoints:
- after daily close
- after purchases/property transactions
- after mission completion
- on deliberate pause/exit where safe

Use a schemaVersion and migration functions. Validate loaded data and provide a safe new-game fallback if a save is corrupt. Provide at least two save slots only if the UI and testing budget allow; one reliable slot is enough for the first prototype.

## 12. Milestone 1 — Playable 3D foundation

Goal: prove that Shop Empire can run as a self-contained 3D game inside Playora before building the economy.

Scope:
1. Add the Shop Empire entry to the existing game catalogue and launch it as an isolated full-screen game view.
2. Create a loading/start screen and an in-game exit/back-to-Playora action.
3. Add the 3D canvas with one small, detailed commercial street block: road, pavement, a few buildings and a recognisable starter shop exterior.
4. Add a controllable player with basic collision and first-/third-person camera switching.
5. Add the persistent left-side minimap showing player position and a few static points of interest.
6. Add contextual interaction for the starter shop entrance; entering/exiting a simple shop interior is the vertical-slice interaction.
7. Add a simple day number and a manual "End Day" action that advances the business calendar and shows a day summary placeholder.
8. Add a basic save/load of player position, camera mode and current day to IndexedDB.

Out of scope for Milestone 1:
- Full customer AI and checkout simulation
- Working supplier purchasing and full product economy
- Employee scheduling
- Property transactions
- Vehicle driving
- Multiple districts/branches
- Online accounts, multiplayer or cloud saves
- Mobile optimisation beyond a responsive HUD shell

Acceptance criteria:
- Existing Playora homepage and three existing games still work.
- Shop Empire opens and exits without stale game state or breaking the app.
- The 3D scene renders on a supported desktop browser with no fatal console errors.
- Player can move, collide with the environment and enter/exit the starter shop.
- First-person and third-person cameras both work and can be switched repeatedly.
- Left minimap tracks player position and its markers align with the scene.
- End Day advances exactly one business day and produces one summary.
- Reloading the game restores the saved day, player position and camera mode.
- Game can be built with the repository's existing npm run build command.
- No Render deployment is triggered as part of this milestone.

## 13. Later milestones

- Milestone 2: working starter shop, products, suppliers, inventory, checkout and daily profit/loss.
- Milestone 3: customers, cashier/stockers, wages, demand and store upgrades.
- Milestone 4: property listings, inspections, rent/purchase and second branch.
- Milestone 5: delivery van, wholesale logistics, warehouse and branch stock transfers.
- Milestone 6: additional business categories, managers, competitors and city districts.
- Milestone 7: polish, performance, balancing, mobile controls and release readiness.

## 14. Working and release process

- Implement in small, reviewable commits on master unless a separate feature branch is explicitly chosen.
- Do not remove or replace existing Playora systems without a demonstrated need.
- Run npm run build and relevant tests when an environment is available; report honestly what was and was not tested.
- Inspect actual browser rendering before visual sign-off when possible.
- User pulls and tests locally.
- Render remains manual-deploy only. Do not deploy until the user explicitly approves.

## 15. Immediate next implementation task

Begin Milestone 1 by checking the full existing game-launch flow and current CSS conventions, then add the Shop Empire module skeleton and compatible 3D dependencies. Implement the smallest playable vertical slice first: one street block, one shop entrance, player movement, camera switching and left minimap. Do not begin the full economy until this foundation is stable.


## 16. Milestone 1 implementation status (27 December 2026)

Initial prototype code has been added:
- Shop Empire catalogue entry and original SVG cover.
- Isolated full-screen game view.
- React Three Fiber canvas with a compact commercial street block and starter-shop facade.
- Keyboard movement (WASD / arrow keys) with basic world bounds.
- First-person / third-person camera toggle.
- Left-side city minimap with player and points-of-interest markers.
- Shop entrance interaction (E key or on-screen prompt) and a simple interior view.
- Business-day counter, manual End Day action and placeholder closing summary.
- Local save/restore for day, player position and camera mode.

Current implementation is a functional visual foundation, not yet a production-realistic asset pass. The city and shop currently use procedural primitive geometry. Replace these with licensed or original high-quality GLB assets after the scene scale and interaction loop are approved.

Current physics are lightweight movement bounds and simple collision constraints. Rapier integration is deferred until the movement/scene foundation is validated.

Build validation has not yet been run in the remote editing environment. package.json now includes Three.js, React Three Fiber and Three.js type definitions. The existing package-lock.json still needs to be regenerated with `npm install` on a machine with npm registry access; do not use `npm ci` or deploy until the updated lockfile is committed to the repository.


## 17. Milestone 2 implementation slice (27 December 2026)

Added to the existing Shop Empire prototype:
- Eight starter grocery products across bakery, dairy, drinks, snacks, household and pantry categories.
- Shop management panel with available cash, inventory valuation and stock counts.
- Wholesale restocking in batches of five, limited by shelf capacity and available cash.
- Retail price adjustments in 25-cent increments, with a minimum price above wholesale cost.
- Day-close demand simulation. Product demand responds to the configured retail price; sales are capped by available stock.
- Daily close report separating sales revenue, cost of goods sold, daily rent and net operating profit.
- Cash and product inventory are included in the existing localStorage save record. Existing Milestone 1 saves migrate with the default starting cash and starter inventory.

Current simulation boundaries:
- Customer demand is calculated at day close; visible customer agents, queues and a live checkout are not implemented yet.
- Supplier ordering is an abstract management action; no supplier visit, delivery vehicle or delivery lead time yet.
- One starter store only. Payroll, utilities, taxes, upgrades and branches remain future work.
- Economy values are prototype tuning values and need balancing after playtesting.
- Build and browser validation for this milestone are pending local verification. No Render deployment is authorised.


## 18. Milestone 3 presentation and navigation upgrade (27 December 2026)

Implemented in the prototype:
- Mouse-look using browser pointer lock: click the 3D scene or Mouse Look; Escape releases the pointer.
- Camera-relative WASD/arrow movement, so movement follows the current view direction.
- Mouse-wheel third-person camera distance adjustment.
- Separate, always-visible First Person and Third Person buttons.
- Enlarged minimap and expanded map labels/legend.
- Rebuilt the player as a visible stylised humanoid with head, torso, arms, legs and shoes (hidden in first-person mode).
- Reworked the starter store into a walk-in supermarket shell with a clear entrance, open interior volume, long stocked aisles, refrigerated wall cases, checkout counter and overhead lighting.
- Improved city block continuity and street frontage.

Validation caveats:
- This remains a procedural Three.js prototype, not a photorealistic asset build. Character and shop fixtures are geometric stand-ins; production-quality GLB/GLTF models and authored textures can replace them later.
- Interior movement currently uses bounds rather than shelf-by-shelf collision; customers, cashier NPCs, animated doors and live checkout are not included in this visual/navigation slice.
- Local TypeScript build and interactive browser verification are pending. Do not deploy until local build and playtest pass.


## 19. Updated creative direction and Milestone 4 plan (28 December 2026)

The product direction is now explicitly:
- Visual style: hybrid 3D. The city, architecture, storefronts, interiors and vehicles should have grounded realistic proportions/materials; characters should use a polished, expressive game-art style.
- Gameplay priority: open-world exploration first, business management second. Business progression remains the long-term goal, but the player should have meaningful reasons to explore the neighbourhood, discover locations and meet people.
- Keep the existing first-/third-person camera choice and day-based business calendar.

Milestone 4 — Exploration and living city:
- 4A: stabilise player movement, input lifecycle and collision against district buildings, parked vehicles and trees. Preserve the shop entrance interaction and current business systems.
- 4B: improve the district environment and replace high-visibility primitive stand-ins with original or properly licensed optimised GLB/GLTF assets. Do not treat flat generated images as 3D models.
- 4C: add a small number of lightweight ambient pedestrian NPCs with simple walk/idle routines. Avoid expensive full AI simulation in the first pass.
- 4D: add discoverable landmarks, exploration objectives and a map that reflects discovered/important locations.

Implementation note for the current 4A code:
- Keyboard movement is now frame-rate independent while a movement key is held, with diagonal normalisation and separate indoor/outdoor movement speeds.
- Basic axis-resolved collision checks prevent walking through the current district building footprints, parked cars and tree placements.
- The movement loop reads the latest mouse-look yaw without tearing down and recreating its input listeners on every mouse movement.
- This is still lightweight prototype collision, not a full physics engine. Shop fixture collision, slopes, steps, doors, vehicle physics and robust character-controller behaviour remain out of scope until the current controls are locally validated.

Acceptance gates before moving to 4B:
1. `npm run build` completes with no TypeScript or Vite errors.
2. Holding WASD moves continuously and smoothly; diagonal speed is not faster than straight-line speed.
3. Releasing keys or switching browser tabs stops movement cleanly.
4. Mouse-look continues working while movement keys are held.
5. Player cannot walk through district buildings, parked cars or trees, and can still reach and enter the starter shop.
6. First-person and third-person camera switching, the shop management panel, day close and existing saves remain functional.

No Render deployment is authorised. User should pull, build and playtest locally before the next pass.


## 20. Milestone 4B/4C exploration presentation pass (28 December 2026)

Implemented in the current procedural prototype:
- City building facades now include framed glass, window mullions, ground-floor doors and glazing, storefront sign bands, facade trim and roof parapets.
- Added eight lightweight ambient pedestrian characters on the two pavement lanes. Their movement is deterministic and animated locally with simple limb swings; they are ambient scenery, not customer AI and do not yet interact with the player or stores.
- Added map symbols and legend labels for the wholesale supplier, property office and café district, alongside the starter store and player marker.
- Updated the browser smoke workflow to run `npm run build` and, by default, launch the freshly built Vite preview for Playwright checks. Supplying an optional target URL still allows a manually dispatched run to test a chosen deployed site.

Current limitations:
- The new map landmarks are navigation placeholders only. The property office and café are not yet enterable world locations, and the wholesale supplier is not yet connected to a delivery or purchase mission.
- Pedestrians currently follow simple looping pavement routes; they do not avoid one another, cross streets, enter shops or respond to player actions.
- Building facades are still procedural geometry. This pass does not yet integrate external GLB/GLTF production assets, high-resolution authored textures or a true asset streaming/LOD pipeline.
- The map is still a stylised overview, not a fully discovered/fog-of-war navigation system.

Next acceptance checks:
1. Run `npm run build` locally and resolve any reported compiler errors before browser testing.
2. Confirm the eight pedestrians render and loop without visible jitter or severe performance drops.
3. Inspect building facade proportions, storefront details and map marker visibility in both camera modes.
4. Confirm the player can still move, enter/exit the supermarket, and operate the existing business panels.
5. Only after these checks, consider integrating original/licensed 3D assets and making the map locations physically explorable.

No Render deployment is authorised.


## 21. Milestone 4D — interactive district landmarks

The exploration district now contains three physical landmark structures: Central Wholesale Market, Metrovale Property Office, and The Corner Café. Each has a proximity-based interaction prompt and can be opened with the interaction key.

- **Wholesale Market:** opens the existing store-management interface so the player can replenish inventory and review retail prices.
- **Property Office:** introduces the future property/branch system and clearly identifies it as planned rather than pretending purchases are implemented.
- **Corner Café:** establishes a neighbourhood destination; social and player-rest features remain future work.
- Landmark footprints are included in the outdoor collision checks.
- This milestone adds discoverable destinations and interaction feedback, not full property ownership, café services, NPC dialogue, or a complete supplier transaction system.


## 22. Milestone 5A — living city traffic and pedestrian pass

The central district now has a lightweight ambient activity layer:

- Six animated traffic vehicles travel along the main avenue in two opposing lanes, with varied speeds, body colours, glazing, wheels, headlights and rear lights.
- Two animated traffic signals cycle through green, amber and red visual states at selected intersections.
- Eight sidewalk pedestrians now swing both arms and legs as they follow their ambient walking routes.
- A compact HUD activity indicator reports the ambient vehicle and pedestrian counts.

These are ambient world systems. Traffic currently follows deterministic looping paths; it does not yet use lane-changing, junction right-of-way, collision avoidance, parking logic or traffic-aware pedestrian navigation. Pedestrians do not yet have schedules, destinations, dialogue, shop-entry behaviour or customer purchasing AI. Those remain separate simulation milestones.

The scene continues to use procedural Three.js geometry. Production vehicle and character assets, skeletal animation, and richer materials can be integrated as the art pipeline is established.

## 23. Milestone 5B — pedestrian route behaviour and traffic signal pass

The ambient district layer now has a more readable movement rhythm:

- Pedestrians travel along their sidewalk lane, pause briefly at each end of their route, turn around and walk back rather than instantly teleporting to the start of a one-way loop.
- Arm and leg swing stops during the short idle pauses, making the route endpoints read as intentional waits.
- Traffic signals now show separate red, amber and green lamps with a timed cycle instead of changing the colour of a single lamp.
- The existing six traffic vehicles continue to follow their two opposing avenue loops.

This remains lightweight ambient behaviour. Pedestrians do not yet have individual destinations, collision avoidance, crosswalk navigation, dialogue or shop/customer routines. Vehicles do not yet obey signals or avoid the player. These are intentionally deferred until the movement and scene performance are playtested.

Validation: the code was committed, but no local build or browser run has been performed in this editing environment. The user should run `npm run build` and inspect the scene locally before any Render deployment.

## 24. Milestone 5C — signal-aware traffic

Traffic vehicles now respond to the district's two timed traffic signals:

- Vehicles in the northbound/southbound avenue lanes approach their corresponding stop lines.
- When the signal enters amber or red, a vehicle approaching the stop line decelerates to a stationary hold point rather than continuing through the junction.
- Vehicles remain stopped while the signal is amber/red and resume when the cycle returns to green.
- Vehicle progress is advanced frame-by-frame, so waiting at a signal does not cause the car to jump forward when the light changes.

This is a first traffic-rule pass, not a full traffic simulation. Vehicles do not yet queue with safe following distances, turn at junctions, detect pedestrians, or yield to the player. The two junctions are controlled independently by their corresponding approach direction.

Validation: changes are committed but have not been built or exercised in a browser in this environment. Run `npm run build` and inspect traffic at both signals locally. No Render deployment is authorised.


## 25. Milestone 5D — player-aware pedestrian reactions

Ambient pedestrians now respond when the player approaches within a short personal-space radius:
- The nearby pedestrian pauses their walking cycle and holds their current position instead of continuing through the player.
- The character turns to face the player while nearby, then resumes the existing sidewalk round-trip route after the player moves away.
- A small visual attention marker appears above the pedestrian during the encounter.
- The player position is passed into each pedestrian from the city scene; pedestrians are kept unaware of the player while the player is inside the supermarket.

This is a lightweight proximity reaction, not full pedestrian AI. NPCs still do not navigate around obstacles, talk, cross streets, enter shops, shop for goods or maintain individual schedules. No dialogue choices or customer purchasing behaviour are implied by this milestone.

Validation: code is committed, but no local build or browser test has been run in this editing environment. Run `npm install` and `npm run build`, then inspect the pedestrian reactions in both camera modes. No Render deployment is authorised.


## 26. Milestone 5E — supermarket customer routines

The supermarket interior now renders three lightweight customer NPCs with staggered 42-second routines:
- Enter through the front of the store.
- Walk through the shelf aisles and pause at browsing points.
- Move to a checkout queue position, wait, then leave through the entrance.
- Use simple procedural limb movement while walking and stop animating while browsing or waiting.
- Display a store-active status line while the interior is open.

Scope note: these are visual NPC routines, not yet an economic customer simulation. They do not reserve or remove inventory, choose products based on demand, pay at the till, change cash/revenue, or affect the daily report. The checkout is represented by a queue/wait point near the existing counter. Those transactional behaviours are a separate next milestone.

Validation: changes are committed, but no local TypeScript build or browser test has been run here. Please run `npm install` and `npm run build`, then enter the shop and observe a full customer loop before deploying. No Render deployment is authorised.


## 27. Milestone 5F — transactional supermarket customers

The supermarket's customer loop now connects to the business economy rather than remaining visual-only:

- While the supermarket is open and the management/day-close overlays are not active, a customer checkout is simulated at a short interval.
- Each checkout chooses an in-stock product using its demand value as a weight. Retail pricing modifies that weight, so high-demand and sensibly priced products are more likely to sell; each purchase contains a small quantity constrained by available stock.
- Completed checkouts deduct units from inventory, add the sale total to available cash, and accumulate revenue, cost of goods sold and units sold for the current business day.
- A live checkout feed shows recent customer purchases and sale totals while inside the supermarket.
- The management screen exposes today's sales and sold-unit count, and flags products at low stock.
- Daily close now uses the actual accumulated checkout ledger and charges daily rent. It no longer fabricates an additional batch of sales at day close.
- The current-day sales ledger is persisted in the existing local save alongside cash and inventory.

Simulation boundaries:
- Purchases are lightweight time-based events, not yet linked to the exact animation stage or physical basket of a specific rendered customer.
- Customer choice is currently product-level and price-sensitive; customer profiles, individual product preferences, queues, service speed, returns, taxes, supplier deliveries and a deeper loyalty model remain future systems.
- If the store is closed, customer checkout events pause. The current model intentionally does not run an offline/away-time simulation.

Validation status: GitHub Actions passed the production TypeScript/Vite build and the Chromium browser smoke suite on the current implementation. The suite verified keyboard movement, camera switching, shop entry/exit, live checkout, management sales metrics, cashier hiring, payroll accounting, daily close and day advancement. It reported no uncaught page errors, console errors or failed network requests. This tested the freshly built local preview, not the Render production deployment.


## 28. Automated verification for Shop Empire changes

The Shop Empire Playwright workflow now runs on relevant pushes to the master branch as well as manual dispatch. It installs dependencies, runs the production TypeScript/Vite build, launches the local production preview, and exercises the 3D scene in Chromium. The browser checks now include a real timed customer checkout, the live sales feed, today's-sales management metric, and the daily close report.

This CI workflow does not deploy to Render. Production deployments remain manual and require the user's approval after local/CI validation.


## 29. Milestone 5G — stockouts and customer reputation

Customer product selection now considers the demand weight and retail-price factor across the full catalogue, including products that are out of stock. If a customer selects an unavailable item, the event is recorded as a missed visit, the live feed reports the stockout, and shop reputation decreases. Successful purchases improve reputation modestly when pricing remains reasonable; excessive pricing reduces it. Reputation and missed-customer counts are included in the management view and daily close, and reputation is saved with the game.

This is an initial aggregate reputation model. It is not yet a full customer loyalty system with named customer profiles, review text, district-level competition or persistent customer histories.


## 30. Milestone 5H — first store employees

The first staff-management loop is now available in the store operations panel:
- Hire one cashier for a daily wage. The cashier shortens the interval between customer checkouts.
- Hire one stockroom assistant for a daily wage. The assistant increases the quantity in each manual restock order from five units to ten.
- Either role can be released from the same panel; staff composition is persisted in the local save.
- Daily payroll is charged at business close and shown separately from rent in the daily report. Net operating profit includes payroll.

The current roles are deliberately simple, with one hireable slot per role. Employee schedules, skill progression, morale, shift coverage, individual assignments and branch staffing remain future work.


## 31. Automated checks and staff test coverage

The browser smoke suite now seeds a deterministic save at the starter shop entrance so it can test keyboard movement and the enter/exit flow without depending on slow software-rendered movement across the entire district. It also checks the cashier hire action and payroll row in the daily report. CI runs are grouped by branch and stale runs are canceled when newer Shop Empire commits arrive, avoiding a queue of redundant builds. The production build and full browser smoke suite passed on commit 506174346ebc5d85207bf9f794ab26315973ee69. The workflow tests a local production preview and does not deploy to Render.


## 32. Milestones 5I–5K — customer baskets, suppliers and business finance (28 December 2026)

Implemented in the current prototype:
- Customer purchase flow now has a browse/basket stage followed by a checkout stage. A visible active-basket HUD shows the shopper and selected product/quantity; stock, revenue, cost of goods sold and reputation update at checkout.
- Three supplier choices are modelled with category-sensitive wholesale price factors. Orders reserve capacity, are paid upfront, persist in the save, and are received at the start of the next business day.
- Added a basic working-capital loan with a borrowing cap, partial repayments and daily interest.
- Added utilities and configurable local marketing expenses to daily close.
- Added a first property-acquisition loop: purchase an autonomous neighbourhood retail outlet from the property office. Branches contribute modelled daily revenue, cost of goods and operating expenses.
- Extended save migration with defaults for pending supplier orders, loan balance, marketing level and branch count.
- Browser smoke coverage now includes the supplier order queue, finance controls and the daily expense rows.

Important simulation boundaries:
- The current basket is an economic customer state shown in the HUD; the rendered shopper animation is still a separate lightweight route and is not yet driven by the same customer entity. Individual customer profiles, basket item variety, aisle-specific navigation, physical checkout animations and checkout queues remain to be integrated.
- Supplier pricing is a small deterministic comparison model, not a live external market. Delivery is an abstract next-business-day receipt; trucks, loading bays, supplier reputation and warehouse capacity are not yet simulated.
- Branches are currently autonomous financial outlets, not independently explorable 3D interiors. They do not yet have separate shelf inventory, staff rosters, upgrade trees or branch-specific cash accounts.
- Loan terms are intentionally simple prototype tuning values. No credit score, collateral, default/insolvency, variable interest or lender negotiation exists yet.
- Marketing currently changes daily spend only; campaign reach, conversion attribution and customer segments are future work.

Validation:
- The GitHub Actions workflow is being used for the TypeScript/Vite production build and Chromium browser smoke checks. Results must be read from the latest completed run before describing this milestone as verified.
- No Render deployment is authorised. Production remains on the last manual deployment until the user chooses to deploy.


## 33. Milestone 5L — perishable stock and shelf-life simulation (28 December 2026)

- Product stock is now tracked as inventory batches with quantities and expiry business days.
- Starter categories have tuned shelf lives: bakery and dairy are short-lived; drinks, snacks, pantry and household products last longer.
- Existing saves migrate into a single opening inventory batch without losing stock.
- Supplier receipts create new dated batches and respect remaining shelf capacity after expired inventory is removed.
- Checkout consumes the earliest-expiring batch first (FEFO), preventing newer stock from being sold ahead of older stock.
- At business-day rollover, expired units are removed, the report records spoilage and store reputation receives a modest waste penalty.
- Store management displays each product's shelf life and next expiry; daily close reports spoiled units.
- Browser smoke checks cover shelf-life visibility and the spoilage report row.

Remaining inventory work: physical shelf capacity and backroom stock separation, product expiry markdowns, damaged goods, automated reorder thresholds, category-level seasonal demand, multiple suppliers chosen by player, supplier contracts, warehouse capacity and truck delivery interactions. Current expiry dates are business-day simulation values, not real calendar timestamps.


## 34. Milestone 5M — employee progression and morale

- Existing saves migrate employees to baseline skill and morale values.
- Hiring now charges a one-time role-specific fee in addition to daily payroll.
- Staff can be trained with a cash investment, increasing skill up to level 5.
- Staff morale can be improved through a paid morale boost; profitable business days improve morale slightly and loss-making days reduce it.
- Cashier skill and morale influence checkout throughput; stockroom assistant skill and morale influence replenishment quantities.
- The management panel shows employee skill/morale and exposes training, morale and release controls.
- Browser smoke coverage verifies hiring, skill progression and morale controls.

Still future work: multiple employee slots, named worker roster, shift schedules, breaks, absenteeism, experience progression from tasks, role transfers, manager delegation, department-level assignments and genuinely animated employee work routines. The prototype currently models one cashier and one stockroom assistant, and their effects are numerical rather than fully embodied NPC behaviour.


## 35. Milestone 5N — financial model consistency pass

- Marketing now increases simulated customer visit frequency rather than acting only as a daily expense.
- Branch operating cash flow now deducts the branch cost of goods as well as its operating expense, keeping cash movement aligned with the branch profit calculation.
- Partial loan repayment now pays the lesser of the requested amount and outstanding principal, preventing accidental overpayment.



## 36. Milestone 5O — shared shopper identity and physical store route (28 December 2026)

- The currently active economic customer is now assigned to one of the three rendered supermarket shoppers using the same customer identity shown in the live basket HUD.
- That shopper follows a store route from the entrance to a product-category aisle, browses, approaches the checkout counter and exits; the other shoppers continue their ambient routines.
- The selected aisle route responds to the product in the active basket, so the visual shopping trip is no longer wholly independent of the transaction state.
- Browser smoke coverage now checks the live basket HUD and waits for a completed stock-backed sale rather than treating the initial browsing event as proof of checkout.

Scope and validation boundaries:
- This is the first shared identity/visual route milestone, not yet a fully physical inventory interaction. Product units are still reserved/consumed by the transaction logic at checkout, not by a shopper hand reaching to a specific shelf mesh.
- Only one active economic basket is simulated at a time. Multi-item shopping lists, budgets, customer profiles, shelf depletion visuals, abandoned carts, a physical queue and cashier animation remain subsequent milestones.
- The route is a lightweight procedural animation; it does not yet use a skeletal character rig or production character assets.
- GitHub Actions is responsible for validating the production build and Chromium smoke suite. Check the latest run before treating this milestone as verified. No Render deployment is authorised.


## 37. Milestone 5P — customer shopping lists, budgets and visible shelf stock (28 December 2026)

- Economic customers now receive a small multi-item shopping list (up to three distinct products), a spending budget and a preferred product category.
- Product selection remains weighted by demand and price attractiveness; additional list items are selected from available inventory with a preference-category bias.
- Checkout fulfils each line against available stock and the remaining customer budget, updates each product independently, consumes dated stock batches FEFO, and aggregates revenue, COGS and sold units.
- Partial baskets are supported: unavailable or unaffordable lines are counted as missed while fulfilled lines still complete the sale. A fully unfulfilled basket is recorded as a missed visit.
- The live basket panel shows requested items, the customer's budget and category preference.
- The supermarket's shelf facings now render from live inventory quantities. Low or depleted stock visibly reduces the number of product facings rather than leaving every shelf permanently full.
- Browser smoke coverage checks that budget and preference details are present in the active basket.

Boundaries:
- Customer shopping lists are currently generated procedurally; persistent individual customer profiles, explicit customer budgets over time, brand preferences, and household-level repeat buying remain future work.
- Shelf facings are visual stock indicators, not individually pickable physics objects. There is not yet a separate backroom stock pool, shelf replenishment interaction, or shelf capacity accounting.
- The physical checkout lane and animated cashier remain a later milestone.


## 39. Milestone 5R — physical checkout lane and animated cashier (28 December 2026)

- Replaced the generic counter block with a recognisable checkout station: conveyor surface, scanning zone, register display and a checkout queue lane.
- Added visible floor queue markers aligned with the three shopper positions.
- Added a procedural cashier character behind the counter. The cashier performs a repeating scan motion while an economic customer basket is active.
- The active shopper's existing route terminates at the checkout queue positions, visually connecting the shared customer identity to the checkout area.
- Existing checkout accounting remains the source of truth for payments, inventory, revenue and COGS; the cashier animation is presentation feedback tied to the active basket.

Boundaries:
- There is still one active economic basket at a time. Queue markers represent physical queue positions, but additional customers are not yet separate concurrent basket/checkout jobs.
- Product scanning is currently an animated visual cue, not yet a per-item scan event or barcode interaction. Multiple checkout lanes, self-checkout, payment methods, cashier shift coverage and wait-time satisfaction remain future work.
- The cashier is procedural geometry rather than a rigged character asset.


## 40. Milestone 5S — physical product pickup and carried shopping basket (28 December 2026)

- The active economic customer now follows a timed in-store route: entrance, selected product aisle, shelf approach, pickup, checkout queue and waiting position.
- Product packages animate from their corresponding shelf locations into the shopper's carry area during the pickup window.
- The shopper reaches toward the shelf during pickup, then visibly carries a hand basket containing coloured product representations while walking to the till.
- The live basket HUD now describes the pickup-and-carry stage, and the browser smoke suite captures a dedicated shopper-pickup screenshot and checks the new status.
- The pickup sequence is synchronised to the existing customer basket start time and the next checkout tick; the shopper waits at the queue until the transaction resolves.

Scope and accounting boundaries:
- The product meshes and hand-basket contents are presentation objects. Inventory remains authoritative in the product ledger and is decremented at checkout, not when the animated package reaches the shopper.
- A basket can contain multiple product lines, but the shopper currently routes to the primary product's aisle. Multi-aisle route planning, physical shelf-slot reservations, exact item-by-item stock removal, scan events and multiple concurrent economic customers remain subsequent milestones.
- Shopper arms and basket are procedural geometry, not imported rigged character assets.

Validation:
- The Shop Empire GitHub Actions workflow runs the production TypeScript/Vite build and Chromium browser smoke suite, including the new pickup HUD assertion and screenshot. Read the latest run before describing this milestone as passed.
- This workflow tests the freshly built local preview and does not deploy to Render. No production deployment is authorised.


## 41. Visual quality pass — lighting, materials and scene detail (28 December 2026)

This pass raises the rendering baseline of the procedural city and supermarket without adding paid assets or runtime dependencies:

- Added a custom gradient sky dome with a warm sun glow and distance fog tuned for a deeper city horizon.
- Rebalanced lighting with a hemisphere fill, a stronger directional sun, a cool secondary fill and softer PCF shadows with a controlled shadow camera.
- Enabled ACES filmic tone mapping, sRGB output, antialiasing and a higher desktop pixel-ratio ceiling.
- Added facade pilasters, window sills, selected balcony rails, rooftop parapets and rooftop HVAC details to city buildings.
- Reworked roadside trees with branching trunks, clustered low-poly foliage and ground planters rather than two simple spheres.
- Added sidewalk joints, crosswalk markings, road edge details and more defined curb surfaces.
- Improved parked-car silhouettes with layered glazing, bumpers, mirrors, light clusters and metallic wheel hubs.
- Replaced uniform supermarket product cubes with distinct procedural representations for bread, milk cartons, eggs, bottles, snack bags and packaged household goods.
- Added supermarket floor tiling, illuminated aisle markers and ceiling light panels.

Quality boundaries:
- The world is still procedurally modelled. This is a stronger art/lighting pass, not a substitute for authored high-resolution GLB/GLTF buildings, vehicles, character rigs, PBR texture sets or bespoke animations.
- Rendering quality is hardware-dependent. High pixel ratios and shadow maps may be reduced by the browser/device; mobile performance should be checked before raising defaults further.
- No external asset service, paid library, API, or production deployment was introduced.

Validation: the GitHub Actions workflow runs the production build and Chromium smoke suite. The smoke suite's previous failure was a strict Playwright locator matching multiple valid sale-feed rows; the selector has been changed to wait for the first matching sale row. Check the latest workflow before calling this visual pass fully verified.


## 42. Bundled GLB asset integration

A first set of locally hosted PBR GLB models is now bundled under `public/assets/games/shop-empire/models/`: commercial corner shop, apartment building, city car and a tree cluster. They are sourced from the Low Poly City Kit by Kayque Rotondo and Cláudia Dias Roxinol under CC0 1.0; attribution is optional. The exact upstream paths and license links are recorded in `models/ASSET-CREDITS.md`. No runtime third-party asset CDN is used.

The scene loads these models through Three.js `GLTFLoader` and React Three Fiber's cached `useLoader`, cloning each scene instance so repeated buildings, trees and parked cars can share the downloaded asset. Suspense boundaries keep the rest of the world available while assets load. Procedural building fallbacks remain in place for districts not yet migrated. These assets improve model variety and introduce textured/PBR geometry, but the art direction remains stylised low-poly rather than photorealistic; higher fidelity character rigs, detailed traffic and the starter store's exterior/interior remain separate work.


## 43. Traffic vehicle and storefront graphics pass

The moving city traffic now uses the locally bundled `city-car.glb` through the shared GLTF loader rather than the original box-built car. The vehicle's world position and heading remain driven by the existing traffic simulation and signal-stop logic; a procedural fallback is rendered while the model is loading. Parked cars and moving traffic therefore share one locally cached model asset without introducing a runtime CDN dependency.


The city-car GLB includes a wheel-cycle animation clip. The shared `AssetModel` loader can now optionally create a Three.js `AnimationMixer`; moving traffic enables the clip while parked cars remain static. Mixer updates are delta-time based and capped per frame, and actions are stopped/uncached on component cleanup.

The starter supermarket exterior now has a layered entrance canopy, illuminated fascia detailing, vertical facade columns, glazed-door mullions and metallic door hardware. These details build on the existing procedural shell and preserve the current entrance coordinates, collision layout and interaction prompt. This remains a stylised low-poly storefront; branded typography, a fully custom GLB storefront and rigged character assets remain future graphics work.


## 44. Graphics performance and frame-time optimisation (28 December 2026)

The city rendering defaults now favour stable frame time on a wider range of hardware while retaining the stylised lighting direction:
- Capped the default renderer pixel ratio at 1.25 instead of allowing 2x device-pixel rendering. This substantially reduces fragment workload on high-density displays while preserving crisp desktop output.
- Reduced the directional shadow atlas from 2048² to 1024² and tightened its camera frustum around the playable city area to avoid spending shadow-map resolution on distant empty space.
- Bundled GLB scenery instances no longer cast or receive real-time shadows. Their authored materials and baked model shading remain visible; the player and key procedural scene elements continue to anchor the scene with dynamic shadows.
- Removed the 26 per-streetlight point-light sources. Street lamps retain emissive fixtures, while the directional sun, hemisphere fill and ambient lighting continue to light the city. This avoids many additional per-fragment light calculations.
- Reduced the camera far plane to 280 to avoid processing unnecessary distant geometry.
- Updated the browser smoke test to activate the visible Playora exit control through its DOM click handler after keyboard movement, avoiding Playwright's 30-second animation-stability wait on a continuously rendered WebGL scene.

This is a performance-oriented baseline, not a guarantee of a particular FPS on every device. The next profiling step is to measure actual frame time on low-end mobile and desktop hardware, then introduce device-tier quality presets and instanced rendering for repeated city props. No gameplay systems or save data are changed, and no production deployment is triggered.


## 45. Storefront identity and opening camera composition

- Added a locally generated CanvasTexture sign to the starter shop fascia: METRO MART with a short fresh/daily/local tagline. The texture is created once, uses sRGB colour space, and is disposed with the component.
- Increased the default third-person follow distance so the first view establishes more of the street and surrounding district instead of letting the supermarket facade dominate the frame. The existing zoom control remains available.
- The sign introduces no downloaded asset, font dependency or external request.


## 46. Instanced city geometry and adaptive resolution (28 December 2026)

- Replaced individually rendered repeated building window assemblies with four instanced mesh batches per procedural building (frames, glass, sills and mullions). Window positions are generated once per building and uploaded as instance transforms.
- Batched 96 sidewalk joints, 60 crosswalk stripes, 48 road centre dashes and 52 street-lamp parts into five instanced meshes. Main road, sidewalks and cross-street surfaces remain separate large surfaces to preserve the street layout.
- Added an adaptive pixel-ratio controller. It samples frame delta over 2.5-second windows, reduces resolution in small steps when average frame time exceeds roughly 28 ms, and gradually restores it when frame time remains below roughly 19 ms. The baseline is capped at 1x on narrow/mobile screens and 1.25x on larger screens, with a lower bound of 0.75x.
- This approach preserves scene geometry and gameplay while reducing draw-call and pixel workload on slower devices. Actual device FPS still requires testing on target hardware; browser CI uses headless software rendering and is not a representative gaming benchmark.


## 47. Player character polish and browser diagnostics

- Reused the third-person camera target vector rather than allocating a new Vector3 on every frame.
- Added subtle torso sway and head motion during walking and idle, complementing the existing arm and leg gait.
- Added a compact commuter backpack with shoulder straps, front pocket and hardware to improve the player's rear silhouette in the third-person camera.
- Browser smoke checks now record the exact local GLB response list and verify that multiple bundled model families load, without relying on a brittle PerformanceResourceTiming count that previously timed out despite a rendered WebGL scene and no page or console errors.


## 48. Player movement render-work reduction (28 December 2026)

- Player simulation position is now advanced in a mutable ref at the existing movement-tick cadence, so collision checks and movement do not depend on a React state update for every 16 ms tick.
- The React position state used by the minimap, HUD and pedestrian proximity presentation is published at most every 50 ms while moving. This reduces full component-tree reconciliation from roughly 60 updates per second to at most 20 while retaining responsive UI feedback.
- The third-person character mesh interpolates toward its latest simulation position in the render loop; the camera already follows with frame-time-based damping. This keeps visual movement smooth between UI snapshots.
- Entering and leaving the store synchronises the mutable simulation position and React snapshot immediately.

This targets a confirmed source of avoidable CPU work, but it is not a measured FPS guarantee. The GitHub Actions production build and browser smoke test must pass, and real-device frame-time profiling remains necessary. No save schema, business logic, or deployment behaviour is changed.


## 49. Static scene component memoisation (28 December 2026)

- Memoised the static sky, road-detail batches, district landmarks and starter-store shell so movement snapshots do not rebuild their React Three Fiber subtrees.
- Added value-aware comparators for procedural building placements and GLB instances. The comparators compare tuple contents rather than array identity because scene placement tuples are authored inline.
- Moving traffic models still update their animation mixer and transform in the render loop; memoisation only skips unnecessary React component reconciliation when their inputs have not changed.
- This complements the 50 ms UI position snapshot introduced in the previous pass. Browser CI and real-device profiling are still required to quantify the benefit.


## 50. Instanced city road markings (28 December 2026)

- Replaced repeated transverse street markings, curb accents, crosswalk edge lines and cross-street lane dashes with four InstancedMesh batches.
- The batched geometry preserves the existing road layout and material colours while reducing dozens of separately submitted road-marking meshes to four instanced draw calls.
- Instance transforms are built once on mount and uploaded once; the road-marking batches do not perform per-frame CPU updates.
- This optimisation changes only static presentation geometry. Collision, traffic, pedestrian, business and save systems are unchanged.
- Visual alignment and draw-call/FPS impact still require a passing browser run and inspection on representative devices.


## 51. Static GLB frame-loop cleanup (28 December 2026)

- Separated animation playback into a dedicated AssetAnimator component mounted only when a loaded GLB actually has an animation clip and animation is enabled.
- Static parked vehicles and architecture no longer register empty React Three Fiber useFrame callbacks. Animated traffic vehicles retain their AnimationMixer updates and cleanup lifecycle.
- This reduces idle frame-loop subscribers without changing asset geometry, transforms, or animation timing.


## 52. Device-aware rendering quality (28 December 2026)

- AdaptiveResolution now detects small-screen devices, low reported device memory (4 GB or less), and low logical CPU counts (4 or fewer).
- Constrained devices start at a 0.9 pixel-ratio ceiling and disable real-time shadow-map rendering to protect integrated/mobile GPU frame time. Capable devices retain the existing 1.25 ceiling and soft shadow maps.
- The existing rolling frame-time controller continues lowering resolution under sustained slow frames and gradually restoring it when performance headroom returns.
- Device heuristics are conservative hints, not hardware benchmarks; browser/device profiling remains necessary. Visual quality on mobile should be checked after browser verification.


## 53. Live render diagnostics and interior lighting budget (28 December 2026)

- Added a lightweight in-world performance readout that samples React Three Fiber frame cadence once per second and displays estimated FPS plus the previous rendered frame's draw-call count. It writes directly to a DOM ref and does not trigger React state updates.
- Consolidated the supermarket ceiling's three local point lights into emissive ceiling panels plus one broader point light. The panels retain a visible warm glow while fewer local light sources need to be evaluated.
- The readout is intended for comparative before/after profiling on the same device and scene. FPS and draw calls are runtime observations, not CI assertions or a guarantee of a specific frame rate.


## 54. First-person store entry composition and render diagnostics correction

- Moved the interior entry spawn from the middle of the supermarket aisle to the front of the store near the entrance, facing down the aisle. This prevents the camera from starting directly behind a shopper at a shelf and gives the player a clear view into the store.
- Passed the performance HUD DOM ref explicitly into CityScene rather than relying on an out-of-scope parent variable.
- Disabled automatic renderer-info reset while the diagnostic component is mounted, samples average draw calls per frame over its one-second window, and resets the counters after each sample. The previous-frame-only read could otherwise report zero after the renderer's automatic reset.


## 55. Instanced supermarket inventory display and fixture pass (28 December 2026)

- Replaced per-unit shelf product meshes with six shared instanced product batches (cartons, egg packs, bread, bottles, snack packs and generic packaged goods). Instance transforms and per-product tint are prepared when stock changes rather than creating several meshes for every facing.
- Added instanced shelf-edge price rails, refrigerator glass panels and overhead aisle sign panels. These improve retail readability while keeping fixture draw calls bounded.
- Product quantities and positions remain driven by the existing shelf-stock values. The visual batching does not change inventory, checkout, expiry or save data.

## 56. City facade architecture and character expression details

- Added instanced balcony slabs, rails and vertical balusters across selected mid-rise city blocks. The details are grouped into three instanced batches rather than repeated mesh trees per building.
- Added simple low-cost facial and clothing accents to pedestrian and in-store shopper characters to improve readability at normal gameplay distance. The current characters remain procedural rather than skeletal GLB characters; rigged, varied production character assets remain a separate asset-integration milestone.

## 57. Supermarket floor and signage batching

- Replaced the 45 individual floor-tile meshes with one instanced floor batch and converted the four two-part overhead aisle signs into two instanced batches.
- The supermarket's existing floor pattern and aisle locations are preserved. These changes reduce scene draw submissions without changing the business simulation.

## 58. Metrovale world expansion

The explorable city footprint is now approximately 200 world units wide by 360 units long, compared with the previous roughly 110-by-240 footprint. The central commercial avenue remains the orientation anchor, with 24 longitudinal central building rows, a new outer neighbourhood on both sides, and a wider cross-street grid. The outer avenue corridors and sidewalks connect the inner commercial blocks to the new low-rise/high-rise residential and mixed-use skyline.

The outer neighbourhood uses three instanced mesh batches for building bodies, roof caps and inward-facing window bands to keep its added 28 buildings relatively inexpensive in draw calls. Existing detailed central buildings remain individually composed. Collision boundaries and building footprints cover both neighbourhood bands, while pedestrian routes and roadside lighting extend farther along the main avenue. The ground plane, roads, sidewalks and fog range were enlarged to match.

The minimap now depicts a 12-block street grid. Existing landmark pins are positioned against their world coordinates, and the player marker uses the expanded world bounds. This is still a stylised district map rather than a fully streamed navigation map; there is no separate city loading/streaming system or discoverable district fast-travel yet.
