# Chronicle stage artwork

The WebP illustrations in this directory were generated for The Lantern Road with OpenAI ImageGen and ship with the game.

The backdrops depict locations from the supplied Chinese manuscript. They include the village threshing yard, Canglan court, sword vault, coastal station, reef, ridge trail, smithy, mine, cultivated terraces, woods, archive, snow pass, rock shelter, border gate, lantern street, riddle stall, tavern, palace gate and Graycrown’s stone chamber. The chamber was drawn with a flat slab and bare stone walls. The palace-road establishing shot shows the author’s patched stone wall, rows of locust trees and sparse oil lamps. The playable maze uses separate full-resolution tiles and objects.

The transparent sprites use a common full-body pixel-art scale. Graycrown has standing and wounded poses. Molin has a human form and separate running and shielding dragon poses. The renderer animates steps, facing, depth, wing spread, shadows, sword light and weather at runtime.

The festival crowd was drawn as sixteen distinct characters. It includes the ink-green hatchling with a tail flower and candied fruit, the pancake cook, the grandmother with her red dates and the ribbon dragon. The griddle, date basket, chestnut pan and riddle rack are separate props. Six constables have individual armor, scales, weapons and silhouettes. Each character carries the same design from the palace maze into its battle. The maze also includes four paving materials, cover and trap props and a separate palace entrance.

Character assignments live in `../stage-cast.js`, festival activities in `../stage-festival.js`, and constable rosters in `../stage-patrol.js`. The map from the archive, movement, cover, patrols and traps all use `../palace-layout.js`.

`molin-portraits.webp` is a nine-frame expression plate generated with the built-in ImageGen tool, using Molin’s existing cast portrait and his shielding dragon sprite as the references. The brief requested six expressions for the same human boy (surprise, unease, resolve, pleading, farewell and joy) and three for the same young dragon (protecting his father, weeping and listening in shock). The chapter script selects each expression using the original scene and dialogue cues.

`actor-dragon-treated.webp` was edited with ImageGen from the wounded Graycrown sprite. The healers dress his chest and foreleg and immobilize the broken wing with timber splints and linen ties. His figure and speaking portrait use the same artwork.

The three palace healers were generated as a single transparent cast sheet using the original royal physician as reference. The physician carries the dressing, one assistant brings linen, and another brings the splints. Each has a separate sprite.

`actor-prince-rest.webp` depicts Molin with folded wings by his father's paw, edited with ImageGen from his shield pose.

The four WebP illustrations in `../finale-art/` were made for the historical atlas ending with ImageGen. The map shows the mountain crossing between Canglan and the Dragon Realm. The two facing-page illustrations show the box of scales and drawer of letters from the respective endings. The indigo cloth cover bears the title in small seal lettering. The page labels, original narration and closing animation are rendered in the game and adapt to the selected language.

The five ImageGen paintings in `../memory-art/` appear over the palace during Graycrown’s testimony in both languages. In the winter levy, humans and small civilian dragons try to save the seed grain as loaded carts leave. A copper-scaled dragon tends the injured headman. In the autumn raid, a neighbor holds Graycrown’s elderly dragon relative in her lap. His severed horn rests on a confiscated chest under the soldier’s boot. The fire is the one memory set in an entirely human village, as Graycrown specifies: torch-bearing soldiers pass the burning homes while neighbors carry an elder across the bridge. In the last painting, human and dragon delegates collect the rejected petition at the closing gate.
