using System;
using System.IO;
using System.Linq;
using UnityEditor;
using UnityEngine;

namespace Moonmart.Editor
{
    internal static class MoonmartLayout
    {
        [MenuItem("Moonmart/Import placement layout", true)]
        private static bool HasSceneSelection() => Selection.activeGameObject != null &&
            Selection.activeGameObject.GetComponent<MoonmartGame>() != null && !EditorApplication.isPlaying;

        [MenuItem("Moonmart/Import placement layout")]
        private static void Import()
        {
            var game = Selection.activeGameObject.GetComponent<MoonmartGame>();
            string file = EditorUtility.OpenFilePanel("Moonmart World Editor layout", "", "json");
            if (string.IsNullOrEmpty(file)) return;
            try
            {
                var layout = JsonUtility.FromJson<PlacementLayout>(File.ReadAllText(file));
                if (layout?.version != 1 || layout.placements == null)
                    throw new ArgumentException("Select a version 1 Moonmart layout JSON file.");

                var data = JsonUtility.FromJson<WorldData>(Resources.Load<TextAsset>("Moonmart/World").text);
                foreach (var item in layout.placements)
                {
                    var region = data.regions.FirstOrDefault(room => room.id == item?.place);
                    var type = data.placeables.FirstOrDefault(candidate => candidate.id == item?.kind);
                    if (region == null || type == null || float.IsNaN(item.x) || float.IsNaN(item.y) ||
                        item.x < 0 || item.y < 0 || item.y > 900 ||
                        item.x > (region.sceneWidth == region.width ? region.width : region.source))
                        throw new ArgumentException("The layout contains an unknown scene or object, or a placement outside the artwork.");
                    if (!string.IsNullOrEmpty(item.animation) && (!type.character ||
                        !data.actors.First(actor => actor.id == type.id).clips.Any(clip => clip.name == item.animation)))
                        throw new ArgumentException("The layout contains an unknown character animation.");
                }

                Undo.RecordObject(game, "Import Moonmart placement layout");
                game.placements = layout.placements;
                EditorUtility.SetDirty(game);
                UnityEditor.SceneManagement.EditorSceneManager.MarkSceneDirty(game.gameObject.scene);
                Debug.Log($"Imported {game.placements.Length} Moonmart placements. Save the scene to keep them.");
            }
            catch (Exception error) when (error is ArgumentException || error is IOException)
            {
                Debug.LogError("Moonmart layout import failed. " + error.Message);
            }
        }
    }
}

