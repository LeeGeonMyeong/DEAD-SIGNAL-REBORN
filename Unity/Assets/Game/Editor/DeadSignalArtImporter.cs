#if UNITY_EDITOR
using UnityEditor;
using UnityEngine;

public sealed class DeadSignalArtImporter : AssetPostprocessor
{
    private void OnPreprocessTexture()
    {
        if (!assetPath.Contains("Assets/Game/Resources/DeadSignal/Prototype/Art/")) return;
        TextureImporter importer = (TextureImporter)assetImporter;
        importer.textureType = TextureImporterType.Default;
        importer.alphaSource = TextureImporterAlphaSource.FromInput;
        importer.alphaIsTransparency = true;
        importer.mipmapEnabled = false;
        importer.textureCompression = TextureImporterCompression.Uncompressed;
        importer.filterMode = assetPath.Contains("/Sprites/") ? FilterMode.Point : FilterMode.Bilinear;
    }
}
#endif
