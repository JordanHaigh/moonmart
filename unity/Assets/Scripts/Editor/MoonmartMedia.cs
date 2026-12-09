using System;
using System.IO;
using UnityEditor;
using UnityEditor.Build;
using UnityEditor.Build.Reporting;
using UnityEngine;

namespace Moonmart.Editor
{
    [InitializeOnLoad]
    internal sealed class MoonmartMedia : IPreprocessBuildWithReport
    {
        private const string DataPath = "Assets/Resources/Moonmart/World.json";
        private const string MediaPath = "Assets/Resources/Moonmart/Media";

        static MoonmartMedia()
        {
            EditorApplication.delayCall += () => SyncOnLoad();
        }

        public int callbackOrder => 0;

        public void OnPreprocessBuild(BuildReport report) => Sync();

        private static void SyncOnLoad()
        {
            try { Sync(); }
            catch (IOException error) { Debug.LogError(error.Message); }
        }

        [MenuItem("Moonmart/Sync source art and audio")]
        private static void Sync()
        {
            if (!File.Exists(DataPath))
                throw new FileNotFoundException("Missing Moonmart world data.", DataPath);

            var data = JsonUtility.FromJson<WorldData>(File.ReadAllText(DataPath));
            var root = Path.GetFullPath(Path.Combine(Application.dataPath, "..", ".."));
            Directory.CreateDirectory(MediaPath);
            var changed = false;
            foreach (var entry in data.media)
            {
                var source = Path.Combine(root, entry.file);
                var target = Path.Combine(MediaPath, entry.id + Path.GetExtension(entry.file));
                if (!File.Exists(source))
                    throw new FileNotFoundException("Missing Moonmart source media.", source);
                if (File.Exists(target) && File.GetLastWriteTimeUtc(source) == File.GetLastWriteTimeUtc(target) &&
                    new FileInfo(source).Length == new FileInfo(target).Length)
                    continue;
                File.Copy(source, target, true);
                File.SetLastWriteTimeUtc(target, File.GetLastWriteTimeUtc(source));
                changed = true;
            }
            if (changed) AssetDatabase.Refresh();
        }
    }

    internal sealed class MoonmartTextureImport : AssetPostprocessor
    {
        private void OnPreprocessTexture()
        {
            if (!assetPath.StartsWith("Assets/Resources/Moonmart/Media/", StringComparison.Ordinal)) return;
            var importer = (TextureImporter)assetImporter;
            importer.textureType = TextureImporterType.Default;
            importer.mipmapEnabled = false;
            importer.npotScale = TextureImporterNPOTScale.None;
            importer.maxTextureSize = 8192;
            importer.textureCompression = TextureImporterCompression.Uncompressed;
            importer.wrapMode = TextureWrapMode.Clamp;
        }
    }
}

