using System.Collections;
using UnityEngine;

namespace DeadSignal
{
    internal static class PrototypeCombatVfx
    {
        private static Material lineMaterial;

        public static IEnumerator Attack(Vector2 origin, Vector2 impact, Vector2 direction, float radius, int step,
            bool connected)
        {
            if (step != 3)
            {
                float reach = step == 1 ? 0.36f : 0.63f;
                Draw("Strike", new Color(1f, 0.94f, 0.85f), 0.065f, 0.10f,
                    impact + Vector2.up * reach, impact + direction * (reach * 0.55f),
                    impact - Vector2.up * reach * 0.65f);
                yield break;
            }

            Color red = new Color(1f, 0.14f, 0.20f);
            Color hot = new Color(1f, 0.82f, 0.63f);
            Vector2 shoulder = origin + Vector2.up * 0.27f;
            Vector2 elbow = shoulder + direction * 0.52f + Vector2.up * 0.32f;
            Vector2 fist = impact - direction * 0.16f + Vector2.up * 0.11f;
            LineRenderer arm = MakeLine("Mutated arm", new Color(0.24f, 0.025f, 0.07f), 0.53f);
            SetPoints(arm, shoulder, elbow, fist);
            LineRenderer armVein = MakeLine("Mutation highlight", red, 0.10f);
            SetPoints(armVein, shoulder + Vector2.up * 0.05f, elbow + Vector2.up * 0.08f, fist);
            LineRenderer shockwave = MakeLine("Expanding shockwave", red, 0.13f);
            shockwave.positionCount = 25;
            LineRenderer[] sparks = new LineRenderer[connected ? 6 : 0];
            for (int i = 0; i < sparks.Length; i++)
            {
                sparks[i] = MakeLine("Impact spark", i % 2 == 0 ? hot : red, 0.10f);
                sparks[i].positionCount = 2;
            }

            const float duration = 0.32f;
            float start = Time.unscaledTime;
            while (Time.unscaledTime - start < duration)
            {
                float progress = Mathf.Clamp01((Time.unscaledTime - start) / duration);
                float armFade = 1f - Mathf.InverseLerp(0.27f, 0.74f, progress);
                Color armColor = new Color(0.24f, 0.025f, 0.07f, armFade);
                arm.startColor = arm.endColor = armColor;
                armVein.startColor = armVein.endColor = new Color(red.r, red.g, red.b, armFade);
                arm.endWidth = Mathf.Lerp(0.72f, 0.15f, progress);
                float waveRadius = radius * Mathf.Lerp(0.3f, connected ? 1.65f : 1.2f, Mathf.Sqrt(progress));
                for (int i = 0; i < shockwave.positionCount; i++)
                {
                    float angle = i * Mathf.PI * 2f / (shockwave.positionCount - 1);
                    shockwave.SetPosition(i, impact + new Vector2(Mathf.Cos(angle), Mathf.Sin(angle) * 0.28f) * waveRadius);
                }
                shockwave.startWidth = shockwave.endWidth = Mathf.Lerp(0.14f, 0.02f, progress);
                shockwave.startColor = shockwave.endColor = new Color(red.r, red.g, red.b, 1f - progress);

                for (int i = 0; i < sparks.Length; i++)
                {
                    float angle = Mathf.Lerp(0.26f, 2.88f, i / (float)(sparks.Length - 1));
                    Vector2 ray = new Vector2(Mathf.Cos(angle), Mathf.Sin(angle));
                    float distance = Mathf.Lerp(0.1f, 1.35f, progress);
                    sparks[i].SetPosition(0, impact + ray * distance);
                    sparks[i].SetPosition(1, impact + ray * (distance + Mathf.Lerp(0.47f, 0.08f, progress)));
                    sparks[i].startWidth = sparks[i].endWidth = Mathf.Lerp(0.11f, 0.01f, progress);
                }
                yield return null;
            }

            Object.Destroy(arm.gameObject);
            Object.Destroy(armVein.gameObject);
            Object.Destroy(shockwave.gameObject);
            foreach (LineRenderer spark in sparks)
                Object.Destroy(spark.gameObject);
        }

        public static IEnumerator Bite(Vector2 position)
        {
            Vector2 left = position + Vector2.left * 0.58f;
            Vector2 right = position + Vector2.right * 0.58f;
            LineRenderer top = MakeLine("Upper teeth", new Color(1f, 0.9f, 0.72f), 0.075f);
            LineRenderer bottom = MakeLine("Lower teeth", new Color(1f, 0.9f, 0.72f), 0.075f);
            float start = Time.time;
            const float snapDuration = 0.21f;
            while (Time.time < start + snapDuration)
            {
                float gap = Mathf.Lerp(0.45f, 0.065f,
                    Mathf.SmoothStep(0f, 1f, (Time.time - start) / snapDuration));
                SetTeeth(top, left, right, gap, -0.16f);
                SetTeeth(bottom, left, right, -gap, 0.16f);
                yield return null;
            }

            Object.Destroy(top.gameObject);
            Object.Destroy(bottom.gameObject);
            const float markDuration = 0.26f;
            Draw("Bite impact", new Color(1f, 0.83f, 0.69f), 0.10f, 0.095f,
                position + Vector2.left * 0.62f, position, position + Vector2.right * 0.62f);
            for (int i = -1; i <= 1; i++)
            {
                Vector2 toothMark = position + Vector2.right * i * 0.22f;
                Draw("Bite puncture", new Color(1f, 0.18f, 0.28f), 0.085f, markDuration,
                    toothMark + new Vector2(-0.09f, 0.15f), toothMark + new Vector2(0.09f, -0.15f));
            }
            yield return new WaitForSeconds(markDuration);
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
            SetPoints(line, positions);
            Object.Destroy(line.gameObject, duration);
        }

        private static void SetPoints(LineRenderer line, params Vector3[] positions)
        {
            line.positionCount = positions.Length;
            line.SetPositions(positions);
        }
    }
}
