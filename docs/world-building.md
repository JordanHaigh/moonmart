# Moonmart world-building work log

This historical log records the browser prototype's world-building and visual checks. Current implementation and setup live in the [Unity project](../unity/README.md).

**Focus** · Build the browser world's connected places, camera, and everyday interactions. Use [I LOVE THIS](../art_import/I%20LOVE%20THIS.png) and [BEST ART CANDIDATE](../art_import/BEST%20ART%20CANDIDATE.png) for how play should feel and the [Between concept sheet](../art_import/concept%20art%20special%20scenes/locations/the%20between.png) for destinations.

**Updated 2026-11-24** · Baseline `49eae6b` plus the current uncommitted browser changes.

## Bellwether overworld

Bellwether is a continuous side-scrolling route from Moonmart through Town Square, the homes, Riverside, Bellwether Station, Whisperwood, and the Old Ruins. The coast road left of Moonmart leads to Moonwater Harbour. From the harbour, the coast footpath runs west to the Old Lighthouse. The camera follows the player across district boundaries in both framings. The coast road and the shop door use scene transitions.

Chrome verification covered the full walk east and back, both directions along the coast, the landmark interactions, the parcel delivery, and Moonmart entry and exit. The illustrated map follows the current district, and existing World Editor layouts for Town Square, Whisperwood, and the lighthouse keep their original coordinates.

The built-in ImageGen prompts called for a lantern-lit promenade past row houses, an arched bridge, and a closed railway station, a woodland path past an ivy-covered ruin and crescent wall, a coastal path rising from dirt to quay flagstones, and a parchment map with nine illustrated landmarks. [Riverside panorama](../assets/browser/scenes/bellwether_riverside.jpg) · [Old Ruins](../assets/browser/scenes/bellwether_ruins.jpg) · [Coastal footpath](../assets/browser/scenes/bellwether_coast_path.jpg) · [Bellwether map](../assets/browser/ui/bellwether_overworld_map.jpg)

### Concept-art repaint

Built-in ImageGen repainted the ten town and coast panoramas and their eight join paintings to match the concept art and the pause illustration. The prompts preserved the positions of paths, landmarks, railings, light sources, and horizons while using softer lavender shadows, rounded foliage, and warmer apricot lights. [Bellwether Homes](../assets/browser/scenes/bellwether_homes_storybook.jpg) · [Homes to Riverside](../assets/browser/scenes/bellwether_waterfront_join_storybook.jpg) · [Riverside](../assets/browser/scenes/bellwether_riverside_wide_storybook.jpg) · [Coastal footpath](../assets/browser/scenes/bellwether_coast_path_storybook.jpg)

The waterfront painting holds through the Riverside balcony before blending into the bridge panorama. The moving reflections fade into the surrounding water. Cloud, far-bank, and foreground motion still use the shared route coordinates.

### Lantern Lane

The stone arch between Old Bellwether and the west side of Town Square opens into a 3,200-unit side street. The bakery, crescent well, and clockmaker have animated close-ups and typewriter dialogue. The arch at the west end returns to the Town Square entrance. Lantern Lane also appears on the Bellwether map and in the World Editor.

Built-in ImageGen used the archway and concept art to paint a continuous lavender cobbled lane with amber windows, pink blossoms, and distinct storefronts. Runtime layers animate the lantern light, drifting clouds and petals, and ripples in the well. [Lantern Lane](../assets/browser/scenes/lantern_lane.jpg) · [Bakery](../assets/browser/scenes/inspection_laneBakery_storybook.jpg) · [Crescent well](../assets/browser/scenes/inspection_laneWell_storybook.jpg) · [Clockmaker](../assets/browser/scenes/inspection_laneClocks_storybook.jpg)

### Expanded homes, Riverside, and station

Each district now spans 2,364 walkable world units, about one and a half screens at 1× framing. The cobblestone route runs continuously through the shared garden, river landing, and station platform approach to Whisperwood. Layouts from the original panorama still load. Old Riverside and station placements are mapped proportionally into their expanded districts.

Built-in ImageGen produced four assets from prompts for side-on twilight terraces with a shared garden, a lamplit river promenade with an arched bridge and landing, a timber station with a clock and woodland approach, and an isolated transparent branch to pivot in the wind. In-game layers animate the branches, lamp flicker, and river reflections. [Homes](../assets/browser/scenes/bellwether_homes.jpg) · [Riverside](../assets/browser/scenes/bellwether_riverside_wide.jpg) · [Bellwether Station](../assets/browser/scenes/bellwether_station.jpg) · [Branch](../assets/browser/sprites/bellwether_bough.png)

Chrome checks covered the walk from Moonmart to the ruins and back, both camera framings, the six district landmarks, map tracking, older layouts in the World Editor, and direct launch from disk. Pixel comparisons confirmed animated water, lamps, and branches with normal motion and a steady frame with reduced motion.

### Camera parallax

Painted clouds drift with the wind while the player stands still. The clouds react to 8% of camera travel and the far Bellwether sky to 5.5%. Open-air masks preserve roofs, trees, railings and window trim from the fixed paintings. The shared sky uses cloud cutouts. Bellwether and the Between each have their own palette. Moonmart shows depth through its windowpanes, and the enclosed Hidden Midnight Room uses fixed scenery.

The camera follows the player’s position through turns. Both panes of each Lastlight Express window share a continuous exterior view, which comes to rest at arrival. With reduced motion, the depth layers travel at the path speed and the train window view holds still.

The far cottages at Bellwether Homes scroll at 87% of path speed. The waterfront join and Riverside use the far bank from their own paintings at 92% of path speed. Feathered masks follow the hill and the openings between foliage, roofs and bridge lamps. The bridge, near trees, railings, water and path stay aligned with the walking surface. The treeline continues through the station approach and into Whisperwood at 76% of path speed.

Built-in ImageGen produced the three structural cutouts from prompts for distant slate-roof cottages, a riverside town with a bell tower, and a low stand of pines and deciduous crowns. [Cottages](../assets/browser/sprites/parallax_bellwether_cottages.png) · [Riverside rooftops](../assets/browser/sprites/parallax_bellwether_roofs.png) · [Treeline](../assets/browser/sprites/parallax_bellwether_trees.png)

Built-in ImageGen painted the slate-blue clouds for Bellwether and violet cloud ribbons for the Between. [Bellwether clouds](../assets/browser/sprites/parallax_night_clouds.png) · [Between clouds](../assets/browser/sprites/parallax_between_clouds.png)

All eight town and coast joins have bridge paintings that carry the path and nearby scenery continuously between districts. Chrome verified visible depth artwork in every outdoor location and Moonmart, both travel directions and camera framings, constant scroll rates, fixed walking surfaces, the train stopping, reduced motion, and direct launch of the game and editor.

Built-in ImageGen edited the join references to connect pavement, railings, cobbles, forest tracks and rocky waterfront paths while matching the existing outer edges. A separate prompt asked for a wide indigo skyline with distant pine hills and tiny settlement lights. [Shops to square](../assets/browser/scenes/bellwether_square_join.jpg) · [Square to homes](../assets/browser/scenes/bellwether_homes_join.jpg) · [Homes to Riverside](../assets/browser/scenes/bellwether_waterfront_join.jpg) · [Riverside to station](../assets/browser/scenes/bellwether_station_join.jpg) · [Station to Whisperwood](../assets/browser/scenes/bellwether_woodland_join.jpg) · [Whisperwood to ruins](../assets/browser/scenes/bellwether_ruins_join.jpg) · [Headland to coast path](../assets/browser/scenes/bellwether_headland_join.jpg) · [Coast path to harbour](../assets/browser/scenes/bellwether_harbour_join.jpg) · [Distant skyline](../assets/browser/scenes/bellwether_far_still.jpg)

Nearby flowers and overhanging branches now cross the screen 12% faster than the walking surface. They use the same camera coordinates across district joins and render behind the player and prompts. With reduced motion, the foreground follows the path at the same speed and branch sway is held still. Chrome verified both framings, clear player draw order, and traversal in both directions through town and along the coast.

Built-in ImageGen produced the transparent foreground sprite from a prompt for one low, asymmetrical border of dusky lavender bellflowers and olive leaves, painted to match Bellwether at night. [Flower border sprite](../assets/browser/sprites/bellwether_foreground_flowers.png)

### Foreground by district

Old Bellwether has shopfront flower boxes, Town Square has terracotta pots, and the homes have bellflowers. Riverside uses reeds and cattails, the station has timber sleepers and dry grass, Whisperwood has ferns and mushrooms, and the Old Ruins have ivy-covered masonry. Windblown grass and slate run from the lighthouse along the coast path, with ropes and mooring posts appearing as the path approaches the harbour.

The props share the same foreground parallax across all joins. Reeds start near the end of the homes, ferns appear before the woodland, and ivy reaches back into Whisperwood. Chrome verified the nine foreground looks, both camera framings, player visibility, reduced motion, and uninterrupted travel through town and along the coast.

Riverside reeds sway slowly while the headland grass bends farther and faster in gusts. The roots and slate stay rigid. The wind uses world position and elapsed time, so it carries across the homes-to-river and lighthouse-to-coast joins. Chrome checked both framings, continued 12% foreground parallax, and stationary reeds and grass with reduced motion.

The home bellflowers and Whisperwood ferns sway more gently than the headland grass. The stems bend above their anchored bases, and the mushrooms stay still under the ferns. Chrome checked both camera views, steady parallax through the homes-to-Riverside and station-to-Whisperwood joins, and stationary leaves with reduced motion.

At the ruins, a separate ivy tendril sways over the fixed stone. At the station, the dry grass bends above the fixed sleepers. Built-in ImageGen used the existing masonry's olive ivy as a palette reference for the transparent tendril. Chrome verified the moving leaves and blades, fixed masonry and sleepers, and stationary foliage with reduced motion. [Ivy tendril](../assets/browser/sprites/bellwether_ivy_tendril.png)

Built-in ImageGen produced a transparent eight-cell sheet of low, side-on clusters in the Bellwether twilight palette. The game loads the individual cutouts. [Flower boxes](../assets/browser/sprites/bellwether_foreground_window_box.png) · [Terracotta pots](../assets/browser/sprites/bellwether_foreground_pots.png) · [Reeds](../assets/browser/sprites/bellwether_foreground_reeds.png) · [Railway verge](../assets/browser/sprites/bellwether_foreground_sleeper.png) · [Ferns and mushrooms](../assets/browser/sprites/bellwether_foreground_ferns.png) · [Ivy masonry](../assets/browser/sprites/bellwether_foreground_ivy.png) · [Grass and slate](../assets/browser/sprites/bellwether_foreground_headland.png) · [Mooring post and rope](../assets/browser/sprites/bellwether_foreground_mooring.png)

### Animated inspections

Landmark inspections and story-object discoveries fade into an animated cutaway and back. Dialogue types out at the bottom. Press **E** to reveal the remaining text or return, and use the dialogue buttons for inspection actions. Passage choices, the reflecting pool ripple, the chime and Pip's rainbell action retain their existing behavior.

Built-in ImageGen repainted all 38 landmark and story-object inspections using the Moonmart concept illustrations as the style reference. The prompts kept the original compositions and used rounded forms, lavender shadows, pink flowers, and warm amber light. The game layers animated ripples, drifting petals and mist, moving waterfall spray, starlight, and flickering lamps over the paintings. The story photograph and receipt also show their original clue artwork. [Fountain](../assets/browser/scenes/inspection_fountain_storybook.jpg) · [Moonflowers](../assets/browser/scenes/inspection_moonflowers_storybook.jpg) · [Lighthouse lens](../assets/browser/scenes/inspection_lens_storybook.jpg) · [Platform lantern](../assets/browser/scenes/inspection_lantern_storybook.jpg)

Chrome checked all 38 paintings for distinct frames, animated effects, and still frames with reduced motion. Reduced motion also reveals the complete text immediately.

### Pause menu

The pause menu shows a portrait of the shopfront with a lilac-and-rose awning, pink flowers, and luminous lavender twilight. Built-in ImageGen used the Bellwether exterior and shop interior as style references. On narrow screens the illustration becomes a banner. The lantern flickers and clouds drift while the world is paused. Reduced motion keeps the illustration still. Resume game and Escape return focus to the world. [Pause illustration](../assets/browser/ui/pause_illustration_bellwether.jpg)

## Playable and verified

| Area | Evidence |
| --- | --- |
| Moonmart HUD and shop | Browser checks covered the illustrated toolbar, restocking updates in the stock tray, customer order icons, and petting Miso. |
| Lastlight Express and Forgotten Station | Browser checks covered both train rides, platform landmarks, the route map, and keyboard and pointer interactions. |
| Driftways and Forgotten Shore | Browser checks covered both bridge crossings, the station and Shore connections, the boat inspection, and lighting three lanterns. Save checks covered lantern persistence across reload. |
| [Memory Grove](../assets/browser/scenes/memory_grove.jpg) | Chrome checks covered both boat crossings, the mushroom ring, the pool, and the current stop on the map. A gameplay check ran the whole loop from Moonmart back to Midnight Platform. Visual checks covered the water ripple and six-stop map at desktop width. |
| [Crossing Gate](../assets/browser/scenes/crossing_gate.jpg) | Chrome checks covered the walk from Memory Grove, the chime and Pip’s reaction, the gate, the return arch, the illustrated map at desktop and 390 px, and the World Editor. The full route ran from Moonmart to the gate and back. Canvas checks covered flowing waterfalls, drifting petals, portal sparks, and ripples on the Grove’s pool under normal and reduced motion. |
| [Rainbell Reach](../assets/browser/scenes/rainbell_reach.jpg) | Chrome checked the full route from Moonmart through the Crossing Gate and back, Pip ringing the bell, the lantern response, and the illustrated map at desktop and 390 px. Canvas checks covered waterfalls and moving water under normal and reduced motion. |
| [Bellwether Town Square](../assets/browser/scenes/bellwether_square.jpg) | Chrome checked the walk from Old Bellwether, all three landmarks, the animated fountain, and the return lane. Both new panoramas scroll in either camera view, and the World Editor can pan and place objects past the original scene width. |
| [Background animation](../web/ambient.js) | Canvas checks covered all ten scene effects. Chrome compared background pixels with normal and reduced motion in seven scenes and verified that the pool interaction worked in both modes. |
| Bellwether coast and Whisperwood | Gameplay checks covered the lighthouse and woods round trips. Chrome checked both map views, the moonflowers, and changing water pixels at the harbour and lighthouse under normal and reduced motion. |
| [Placement editor](../web/placement-editor.js) | Chrome checked placing, moving, and removing objects on a zoomed scene. Gameplay checks covered per-scene isolation and loading saved placements. |
| [World Editor page](../editor.html) | Chrome checked opening it from the game on disk, live placement sync, zoomed placement and panning, JSON export, and valid and invalid imports. |
| [Illustrated map and journal](../web/logbook.css) | Chrome checked both map views, scene-card selection, the current-location marker after travel, opening and revisiting journal entries, and early-save gating. Visual checks covered desktop and narrow layouts. |
| Painted map and journal surfaces | ImageGen produced the [Bellwether map](../assets/browser/ui/bellwether_map.jpg), [Between map](../assets/browser/ui/between_map.jpg), and [open journal](../assets/browser/ui/midnight_journal.jpg) from the concept references. Chrome verified both maps, landmark selection, locations, journal discovery gating, and desktop and narrow layouts. |

## Tasks

| Status | Task | Completion check |
| --- | --- | --- |
| Done · Codex | Open Memory Grove from the Forgotten Shore | Verified both boat directions, the mushroom ring, the pool ripple, and the Grove on the route map. |
| Done · Codex | Animate the painted backgrounds | Verified scene-specific motion, the Grove's framing around players and prompts, and reduced-motion behavior in Chrome. |
| Done · Codex | Animate the coast and open regional routes | Verified the harbour and lighthouse water, both new routes, and map switching. |
| Done · Codex | Place small props and character sprites | Verified click placement, moving, removal, scene separation, and loading saved placements. |
| Done · Codex | Build a separate World Editor page | Verified game launch and live sync, editing with a panned camera, and layout export and import. |
| Done · Codex | Illustrate the world map and Midnight Journal | Verified both map views, location and selection states, keyboard shortcuts, and gated illustrated discoveries. |
| Done · Codex | Integrate painted map sheets and journal artwork | Verified hotspot alignment, visible directions, live journal entries, and narrow layouts in Chrome. |
| Done · Codex | Build the Crossing Gate from the Between concept sheet | Verified both paths, the chime response, and the illustrated seventh map stop. |
| Done · Codex | Review the full Between loop | Walked the route from Moonmart to the gate and back, checked landmark prompts, and inspected desktop and narrow map layouts in Chrome. |
| Deferred | June's memory quest | Return to narrative development when requested. The Forgotten Station is already explorable. |

See the [player guide](../README.md) for controls and travel directions.
