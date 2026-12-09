# Moonmart in Unity

Open this directory as a project in [Unity 6.3 LTS](https://unity.com/releases/editor/whats-new/6000.3.25f1). Open `Assets/Scenes/Moonmart.unity`, enter Play Mode, and choose **Start the night shift**. The scene is included in the build settings.

Keep this directory inside the Moonmart checkout. On first open, the Editor copies art, sprites, fonts, and audio from the existing `assets/` into a generated Resources folder. Use **Moonmart > Sync source art and audio** to refresh those copies after editing the source assets.

| Input | Action |
| --- | --- |
| WASD or arrow keys | Walk |
| Shift | Run |
| E or click the prompt | Interact |
| J | Midnight Journal |
| M | Map |
| V | Change camera framing |
| Escape | Close a panel or pause |

Start at Moonwater Harbour. Take the road to Bellwether, enter Moonmart, and restock bread and biscuits at the shelf. Open at the register. After Agnes reaches the counter, scan both items, select a bag, then take cash or card. Close at the register and advance to Night 2 from the shift summary. Serve Pip on a later shift to start the Missing Receipt story. Unity saves progress locally in PlayerPrefs.

Edit the **Placements** list on the Moonmart scene component in the Inspector. You can also import an existing version 1 layout JSON using **Moonmart > Import placement layout**. The import replaces the scene component's list and supports Unity Undo. Save the scene to keep the placements.

[World.json](Assets/Resources/Moonmart/World.json) is the source for regions, paths, interactions, story entries, products, visitors, animation clips, and the media manifest. Edit it directly. Gameplay and rendering live in [Assets/Scripts](Assets/Scripts), with Editor tools in its `Editor` folder. See the [source audio credits](../assets/browser/audio/README.md).

## Codex connection

The project includes Unity Pipeline. With Moonmart open in a licensed Unity Editor, check the live connection with `unity status --project-path C:/devel/moonmart/unity`. On this machine the Codex MCP entry is named `moonmart-unity`.

For a new Windows workstation, install the Unity CLI and register an entry using your checkout path. Then confirm it appears in `codex mcp list`.

```powershell
codex mcp add moonmart-unity -- unity mcp --project-path C:/devel/moonmart/unity --cli-tools
```
