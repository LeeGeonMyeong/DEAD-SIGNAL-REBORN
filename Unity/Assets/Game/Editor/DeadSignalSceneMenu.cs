#if UNITY_EDITOR
using DeadSignal;
using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEngine;
using UnityEngine.SceneManagement;

public static class DeadSignalSceneMenu
{
    [MenuItem("DEAD SIGNAL/Create Test Arena")]
    public static void CreateTestArena()
    {
        const string folder = "Assets/Game/Scenes";
        if (!AssetDatabase.IsValidFolder(folder))
        {
            AssetDatabase.CreateFolder("Assets/Game", "Scenes");
        }

        Scene scene = EditorSceneManager.NewScene(NewSceneSetup.EmptyScene, NewSceneMode.Single);
        GameObject root = new GameObject("Prototype Bootstrap");
        root.AddComponent<PrototypeBootstrap>();
        string scenePath = folder + "/TestArena.unity";
        EditorSceneManager.SaveScene(scene, scenePath);

        var buildScenes = new System.Collections.Generic.List<EditorBuildSettingsScene>(EditorBuildSettings.scenes);
        bool alreadyIncluded = false;
        foreach (EditorBuildSettingsScene buildScene in buildScenes)
        {
            if (buildScene.path == scenePath)
            {
                buildScene.enabled = true;
                alreadyIncluded = true;
                break;
            }
        }
        if (!alreadyIncluded) buildScenes.Add(new EditorBuildSettingsScene(scenePath, true));
        EditorBuildSettings.scenes = buildScenes.ToArray();

        AssetDatabase.Refresh();
        Debug.Log("Test arena created and added to build settings at " + scenePath);
    }
}
#endif
