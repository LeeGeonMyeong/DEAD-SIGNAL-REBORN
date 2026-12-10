using System.Collections;
using UnityEngine;

namespace DeadSignal
{
    internal static class PrototypeCombatVfx
    {
        private static Material lineMaterial;

        public static void Attack(Vector2 origin, Vector2 impact, Vector2 direction, float radius, int step)
        {
            Vector2 side = Vector2.Perpendicular(direction);
            if (step != 3)
            {
                Color color = new Color(1f, 0.94f, 0.85f);
                Draw("Strike", color, 0.06f, 0.11f, impact + side * radius * 0.65f,
                    impact + direction * 0.22f, impact - side * radius * 0.65f);
                return;
            }

            Vector2 shoulder = origin + Vector2.up * 0.32f + side * 0.15f;
            Vector2 elbow = shoulder + direction * 0.55f + Vector2.up * 0.38f;
            Draw("Mutated arm", new Color(0.25f, 0.04f, 0.08f), 0.44f, 0.19f,
                shoulder, elbow, impact);
            Draw("Arm highlight", new Color(0.74f, 0.16f, 0.23f), 0.12f, 0.19f,
                shoulder, elbow, impact);
            Vector3[] wave = new Vector3[21];
            for (int i = 0; i < wave.Length; i++)
            {
                float angle = i * 2f * Mathf.PI / (wave.Length - 1);
                wave[i] = impact + new Vector2(Mathf.Cos(angle), Mathf.Sin(angle) * 0.38f) * radius;
            }
            Draw("Ground shockwave", new Color(1f, 0.17f, 0.24f), 0.12f, 0.24f, wave);
        }

        public static IEnumerator Bite(Vector2 position)
        {
            Vector2 left = position + Vector2.left * 0.46f;
            Vector2 right = position + Vector2.right * 0.46f;
            LineRenderer top = MakeLine("Upper teeth", new Color(1f, 0.9f, 0.72f), 0.055f);
            LineRenderer bottom = MakeLine("Lower teeth", new Color(1f, 0.9f, 0.72f), 0.055f);
            float start = Time.time;
            const float snapDuration = 0.18f;
            while (Time.time < start + snapDuration)
            {
                float gap = Mathf.Lerp(0.35f, 0.06f,
                    Mathf.SmoothStep(0f, 1f, (Time.time - start) / snapDuration));
                SetTeeth(top, left, right, gap, -0.13f);
                SetTeeth(bottom, left, right, -gap, 0.13f);
                yield return null;
            }

            Object.Destroy(top.gameObject);
            Object.Destroy(bottom.gameObject);
            Draw("Bite mark", new Color(1f, 0.2f, 0.28f), 0.065f, 0.24f,
                left + Vector2.right * 0.12f, position + Vector2.down * 0.15f,
                right + Vector2.left * 0.12f);
            yield return new WaitForSeconds(0.24f);
        }

        private static void SetTeeth(LineRenderer line, Vector2 left, Vector2 right, float height, float tooth)
        {
            for (int i = 0; i < 9; i++)
            {
                Vector2 point = Vector2.Lerp(left, right, i / 8f);
                point.y += height + (i % 2 == 1 ? tooth : 0f);
                line.SetPosition(i, point);
            }
        }

        private static LineRenderer MakeLine(string name, Color color, float width)
        {
            if (lineMaterial == null)
                lineMaterial = new Material(Shader.Find("Sprites/Default"));

            LineRenderer line = new GameObject(name).AddComponent<LineRenderer>();
            line.sharedMaterial = lineMaterial;
            line.sortingOrder = 10;
            line.startColor = line.endColor = color;
            line.startWidth = line.endWidth = width;
            line.positionCount = 9;
            return line;
        }

        private static void Draw(string name, Color color, float width, float duration, params Vector3[] positions)
        {
            LineRenderer line = MakeLine(name, color, width);
            line.positionCount = positions.Length;
            line.SetPositions(positions);
            Object.Destroy(line.gameObject, duration);
        }
    }
}
