using System.Collections.Generic;
using System.Linq;
using UnityEngine;

namespace Moonmart
{
    public sealed partial class MoonmartGame
    {
        [Tooltip("Scene placements in Moonmart art coordinates. Use Moonmart > Import placement layout to load a version 1 layout JSON.")]
        public Placement[] placements = System.Array.Empty<Placement>();
        private readonly List<(Placement placement, Placeable type, SpriteRenderer sprite)> placedCast =
            new List<(Placement, Placeable, SpriteRenderer)>();

        private Camera view;
        private Transform scenery;
        private AudioSource music, rain, effects;
        private SpriteRenderer avatar, miso, pip, conductor;
        private readonly Dictionary<string, Sprite> plates = new Dictionary<string, Sprite>();
        private readonly Dictionary<Clip, Sprite[]> frames = new Dictionary<Clip, Sprite[]>();
        private Dictionary<string, Dictionary<string, Clip>> clips;
        private readonly List<(Local local, SpriteRenderer sprite)> localSprites = new List<(Local, SpriteRenderer)>();
        private Material joinMaterial, waterfrontMaterial;
        private Vector2 cameraCenter, companion;
        private float cameraZoom;
        private Rect viewport;

        private sealed class Local
        {
            public readonly string world, actor;
            public readonly float x, y, drift, height;

            public Local(string world, string actor, float x, float y, float drift, float height)
            {
                this.world = world;
                this.actor = actor;
                this.x = x;
                this.y = y;
                this.drift = drift;
                this.height = height;
            }
        }

        private static readonly Local[] Locals =
        {
            new Local("street", "mara", 1008, 683, 0, 142),
            new Local("street", "fern", 1205, 753, 135, 138),
            new Local("street", "miriam_underwood", 795, 761, 235, 137),
            new Local("street", "agnes", 399, 713, 95, 138),
            new Local("harbour", "sabine_kersey", 749, 630, 100, 143),
            new Local("harbour", "beckett_shore", 441, 663, 100, 148)
        };

        private Vector2 LocalPosition(Local local) => new Vector2(
            regions[local.world].WorldX(local.x + (reducedMotion ? 0 : Mathf.Sin(clock * .24f) * local.drift)), local.y);

        private Vector2 CatPosition()
        {
            if (Guiding) return new Vector2(1439, 652);
            float x = petUntil > clock ? petX : 1035 + (reducedMotion ? 0 : Mathf.Cos(sceneAge * .23f) * 275);
            return new Vector2(x, 693 + Mathf.Sin((x - 1110) * .006f) * 19);
        }

        private float petX;

        private static T Media<T>(string id) where T : Object =>
            string.IsNullOrEmpty(id) ? null : Resources.Load<T>("Moonmart/Media/" + id);

        private void PrepareView()
        {
            clips = world.actors.ToDictionary(actor => actor.id, actor => actor.clips.ToDictionary(clip => clip.name));
            view = new GameObject("Moonmart Camera").AddComponent<Camera>();
            view.transform.SetParent(transform, false);
            view.orthographic = true;
            view.clearFlags = CameraClearFlags.SolidColor;
            view.backgroundColor = new Color(.07f, .045f, .11f);
            view.nearClipPlane = .1f;
            view.farClipPlane = 40;
            view.gameObject.AddComponent<AudioListener>();
            avatar = Renderer("Shopkeeper", transform);
            miso = Renderer("Miso", transform);
            pip = Renderer("Pip", transform);
            conductor = Renderer("Conductor", transform);
            foreach (var local in Locals) localSprites.Add((local, Renderer(local.actor, transform)));
            var shader = Resources.Load<Shader>("Moonmart/SceneryBlend");
            if (shader != null)
            {
                joinMaterial = new Material(shader);
                waterfrontMaterial = new Material(shader);
                waterfrontMaterial.SetVector("_Fade", new Vector4(.2f, .11f, 0, 0));
            }

            music = gameObject.AddComponent<AudioSource>();
            music.clip = Media<AudioClip>("music");
            music.loop = true;
            music.volume = .23f;
            rain = gameObject.AddComponent<AudioSource>();
            rain.clip = Media<AudioClip>("rain_on_window_loop");
            rain.loop = true;
            rain.volume = 0;
            effects = gameObject.AddComponent<AudioSource>();
        }

        private void Begin()
        {
            music.Play();
            rain.Play();
            SetPanel(null);
        }

        private void Play(string sound, float volume = .55f)
        {
            var clip = Media<AudioClip>(sound);
            if (clip != null && effects != null) effects.PlayOneShot(clip, volume);
        }

        private static SpriteRenderer Renderer(string name, Transform parent)
        {
            var renderer = new GameObject(name).AddComponent<SpriteRenderer>();
            renderer.transform.SetParent(parent, false);
            return renderer;
        }

        private Sprite Plate(string id)
        {
            if (plates.TryGetValue(id, out var sprite)) return sprite;
            var texture = Media<Texture2D>(id);
            if (texture == null) return null;
            sprite = Sprite.Create(texture, new Rect(0, 0, texture.width, texture.height),
                new Vector2(.5f, .5f), Unit, 0, SpriteMeshType.FullRect);
            plates.Add(id, sprite);
            return sprite;
        }

        private void PlacePainting(string id, float x, float width, int order, bool mirror, Material material = null)
        {
            var sprite = Plate(id);
            if (sprite == null) return;
            var renderer = Renderer(id, scenery);
            renderer.sprite = sprite;
            renderer.flipX = mirror;
            renderer.sortingOrder = order;
            if (material != null) renderer.sharedMaterial = material;
            renderer.transform.localPosition = Location(new Vector2(x + width / 2, Height / 2));
            renderer.transform.localScale = new Vector3(width / sprite.rect.width, Height / sprite.rect.height, 1);
        }

        private void SetScenery()
        {
            if (scenery != null)
            {
                scenery.gameObject.SetActive(false);
                Destroy(scenery.gameObject);
            }
            scenery = new GameObject("Scenery").transform;
            scenery.SetParent(transform, false);
            for (int i = 0; i < route.Regions.Length; i++)
            {
                var strip = route.Regions[i];
                PlacePainting(strip.image, strip.start, strip.width, -200 + i, strip.mirror);
                if (!string.IsNullOrEmpty(strip.join) && joinMaterial != null)
                    PlacePainting(strip.join, strip.start + world.overlap - world.joinMargin,
                        world.joinMargin * 2 - world.overlap, -100 + i, false,
                        strip.id == "riverside" ? waterfrontMaterial : joinMaterial);
            }
            AddPlacements();
            cameraZoom = 0;
            companion = player + new Vector2(leftFacing ? 70 : -70, -58);
        }

        private void AddPlacements()
        {
            placedCast.Clear();
            foreach (var placement in placements)
            {
                if (placement == null || string.IsNullOrEmpty(placement.place) ||
                    !regions.TryGetValue(placement.place, out var region) || region.world != place)
                    continue;
                var type = world.placeables.FirstOrDefault(item => item.id == placement.kind);
                if (type == null) continue;
                var renderer = Renderer(type.label, scenery);
                if (type.character)
                {
                    placedCast.Add((placement, type, renderer));
                    continue;
                }
                renderer.sprite = Plate(type.id);
                if (renderer.sprite == null) continue;
                float scale = type.height / renderer.sprite.rect.height;
                renderer.transform.localScale = new Vector3(scale, scale, 1);
                renderer.transform.localPosition = Location(new Vector2(region.WorldX(placement.x), placement.y - type.height / 2));
                renderer.sortingOrder = 100 + Mathf.RoundToInt(placement.y);
            }
        }

        private static Vector3 Location(Vector2 point) => new Vector3(point.x / Unit, -point.y / Unit, 0);

        private void Animate(SpriteRenderer renderer, string actor, string animation, Vector2 point, float height, float age)
        {
            if (!clips[actor].TryGetValue(animation, out var clip))
                clip = clips[actor].Values.First();
            if (!frames.TryGetValue(clip, out var sprites))
            {
                var texture = Media<Texture2D>(clip.image);
                if (texture == null) { renderer.enabled = false; return; }
                sprites = clip.frames.Select(frame => Sprite.Create(texture,
                    new Rect(frame.x, texture.height - frame.y - frame.h, frame.w, frame.h),
                    new Vector2(.5f, .5f), Unit,
                    0, SpriteMeshType.FullRect)).ToArray();
                frames.Add(clip, sprites);
            }
            int index = reducedMotion ? 0 : Mathf.FloorToInt(Mathf.Max(0, age) * clip.fps);
            index = clip.loop ? index % sprites.Length : Mathf.Min(index, sprites.Length - 1);
            renderer.sprite = sprites[index];
            renderer.flipX = clip.mirror;
            renderer.sortingOrder = 100 + Mathf.RoundToInt(point.y);
            float scale = height / clip.referenceHeight;
            float bob = reducedMotion ? 0 : clip.bob * Mathf.Sin(age * Mathf.PI * 2 / 2.4f) * height / 156;
            var frame = clip.frames[index];
            // Some source clips anchor the feet a few pixels outside the frame.
            float x = (frame.w / 2 - frame.px) * (clip.mirror ? -scale : scale);
            float y = (frame.h / 2 - frame.py) * scale + bob;
            renderer.transform.localPosition = Location(point + new Vector2(x, y));
            renderer.transform.localScale = new Vector3(scale, scale, 1);
        }

        private void UpdateView(float dt)
        {
            if (view == null) return;
            FitViewport();
            float zoom = wide ? 1 : route.First.zoom;
            float halfWidth = Width / (2 * zoom), halfHeight = Height / (2 * zoom);
            var goal = new Vector2(
                Mathf.Clamp(player.x, halfWidth, route.First.sceneWidth - halfWidth),
                Mathf.Clamp(route.First.sceneWidth > Width ? Height / 2 + 20 : player.y - 152, halfHeight, Height - halfHeight));
            if (cameraZoom == 0 || reducedMotion)
            {
                cameraCenter = goal;
                cameraZoom = zoom;
            }
            else
            {
                float ease = 1 - Mathf.Exp(-4.2f * dt);
                cameraCenter = Vector2.Lerp(cameraCenter, goal, ease);
                cameraZoom = Mathf.Lerp(cameraZoom, zoom, ease);
            }
            view.orthographicSize = Height / (2 * Unit * cameraZoom);
            view.transform.position = Location(cameraCenter) + Vector3.back * 10;
            float raining = shop.Rainy ? (place == "street" ? .22f : place == "shop" ? .12f : place == "harbour" ? .09f : .035f) : 0;
            rain.volume = Mathf.Lerp(rain.volume, raining, dt * 3);
            string gait = Parcel ? "Carry walk" : running ? "Run" : "Walk";
            string animation = moving || Parcel ? gait + " · " + Directions[facing] : "Idle · " + IdleDirections[facing];
            float age = animationAge;
            if (brewing != null)
            {
                animation = "Prep and stir";
                age = 1.82f - (brewUntil - clock);
            }
            Animate(avatar, "player", animation, player, 148, age);
            foreach (var (local, sprite) in localSprites)
            {
                sprite.enabled = place == local.world;
                if (sprite.enabled)
                    Animate(sprite, local.actor, local.drift == 0 || reducedMotion ? "Idle pose" :
                        Mathf.Cos(clock * .24f) < 0 ? "Walk · left" : "Walk · right", LocalPosition(local), local.height, clock);
            }
            miso.enabled = place == "shop";
            if (miso.enabled)
                Animate(miso, "miso", petUntil > clock ? "Lean into pet or brush" :
                    Guiding || reducedMotion ? "Sit and flick tail" :
                    Mathf.Sin(sceneAge * .23f) > 0 ? "Walk · left" : "Walk · right", CatPosition(), 53, clock);
            conductor.enabled = place == "platform";
            if (conductor.enabled) Animate(conductor, "conductor", "Idle pose", new Vector2(790, 698), 164, clock);
            pip.enabled = place == "room" || (IsRailRoute(place) && place != "platform") || place == "platform" && shop.Has("pipMemory");
            if (pip.enabled)
            {
                var target = player + new Vector2(leftFacing ? 70 : -70, -58);
                if (place == "room") target = new Vector2(947, 665);
                if (place == "platform") target = new Vector2(888, 667);
                companion = Vector2.Lerp(companion, target, 1 - Mathf.Exp(-dt * 4));
                Animate(pip, "pip", clock - effectAt < 1.8f ? "Delighted bounce (existing)" : "Hover and drift", companion, 99, clock);
            }
            foreach (var (placement, type, sprite) in placedCast)
            {
                string fallback = type.id == "player" ? "Idle · right" : type.id == "miso" ? "Sit and flick tail" :
                    type.id == "pip" ? "Hover and drift" : "Idle pose";
                Animate(sprite, type.id, string.IsNullOrEmpty(placement.animation) ? fallback : placement.animation,
                    new Vector2(regions[placement.place].WorldX(placement.x), placement.y), type.height, clock);
            }
            foreach (var customer in customers)
            {
                if (place == "shop" && customer.sprite == null)
                    customer.sprite = Renderer(customer.visitor.name, transform);
                if (customer.sprite == null) continue;
                customer.sprite.enabled = place == "shop";
                if (!customer.sprite.enabled) continue;
                string action = customer.visitor.id == "pip" ? "Hover and drift" : customer.moving ?
                    customer.left ? "Walk · left" : "Walk · right" : "Idle pose";
                Animate(customer.sprite, customer.visitor.id, action, customer.position, customer.visitor.id == "pip" ? 102 : 139, customer.age);
            }
        }

        private void FitViewport()
        {
            float scale = Mathf.Min(Screen.width / Width, Screen.height / Height);
            float w = scale * Width, h = scale * Height;
            viewport = new Rect((Screen.width - w) / 2, (Screen.height - h) / 2, w, h);
            view.pixelRect = viewport;
            view.aspect = Width / Height;
        }

        private void OnDestroy()
        {
            foreach (var sprite in plates.Values) Destroy(sprite);
            foreach (var animation in frames.Values)
                foreach (var sprite in animation) Destroy(sprite);
            if (joinMaterial != null) Destroy(joinMaterial);
            if (waterfrontMaterial != null) Destroy(waterfrontMaterial);
        }
    }
}
