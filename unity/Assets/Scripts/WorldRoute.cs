using System;
using System.Collections.Generic;
using System.Linq;

namespace Moonmart
{
    public sealed class WorldRoute
    {
        public Region[] Regions { get; }
        public Point[] Points { get; }
        public Region First => Regions[0];
        private readonly float overlap;

        public WorldRoute(IEnumerable<Region> regions, float overlap)
        {
            Regions = regions.OrderBy(region => region.start).ToArray();
            Points = Regions.SelectMany(region => region.points).ToArray();
            this.overlap = overlap;
        }

        public Region At(float x)
        {
            for (int index = Regions.Length - 1; index > 0; index--)
                if (x >= Regions[index].start + overlap / 2) return Regions[index];
            return First;
        }

        public (float far, float near) Ground(float x)
        {
            for (int index = 1; index < Regions.Length; index++)
            {
                var next = Regions[index];
                if (x < next.start - 80 || x > next.start + overlap + 80) continue;
                float t = (x - next.start + 80) / (overlap + 160);
                t *= t * (3 - 2 * t);
                var left = Edges(Regions[index - 1], x);
                var right = Edges(next, x);
                return (Mix(left.far, right.far, t), Mix(left.near, right.near, t));
            }
            return Edges(At(x), x);
        }

        private static (float far, float near) Edges(Region region, float x)
        {
            if (region.path.Length == 0) return (region.far, region.near);
            float local = Math.Max(0, Math.Min(1, (x - region.start) / region.width));
            local = (region.mirror ? 1 - local : local) * region.source;
            for (int index = 1; index < region.path.Length; index++)
            {
                var next = region.path[index];
                if (local > next.x) continue;
                var previous = region.path[index - 1];
                float t = Math.Max(0, (local - previous.x) / (next.x - previous.x));
                return (Mix(previous.far, next.far, t), Mix(previous.near, next.near, t));
            }
            var last = region.path[region.path.Length - 1];
            return (last.far, last.near);
        }

        private static float Mix(float a, float b, float t) => a + (b - a) * t;
    }
}
