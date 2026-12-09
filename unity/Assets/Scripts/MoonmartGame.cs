using System;
using System.Collections.Generic;
using System.Linq;
using UnityEngine;

namespace Moonmart
{
    public sealed partial class MoonmartGame : MonoBehaviour
    {
        private const string SaveKey = "Moonmart.Shift.v1";
        private const float Width = 1600, Height = 900, Unit = 100, RideSeconds = 7;
        private static readonly string[] Directions =
            { "right", "down-right", "down", "down-left", "left", "up-left", "up", "up-right" };
        private static readonly string[] IdleDirections =
            { "right", "down-right", "front three-quarter", "down-left", "left", "up-left", "back three-quarter", "up-right" };
        private WorldData world;
        private Dictionary<string, WorldRoute> routes;
        private Dictionary<string, Region> regions;
        private Dictionary<string, Feature> features, entries;
        private Shop shop;
        private WorldRoute route;
        private Vector2 player;
        private string place, panel = "start", note, toast, railDestination = "station";
        private int facing;
        private float sceneAge, clock, toastUntil, stepAt, animationAge, brewUntil, petUntil, effectAt = -10;
        private bool moving, running, wide, reducedMotion, trainMap, leftFacing;
        private Feature inspection;
        private float inspectionAt;
        private bool fullInspection;
        private string effect;
        private Product brewing;
        private Point nearby;
        private readonly List<Customer> customers = new List<Customer>();
        private readonly List<Customer> queue = new List<Customer>();
        private readonly HashSet<string> arrived = new HashSet<string>();
        private readonly List<string> scanned = new List<string>();
        private string packing;
        private bool Parcel => shop.Has("parcel") && !shop.Has("delivery");
        private Region CurrentRegion => route.At(player.x);

        private void Awake()
        {
            var source = Resources.Load<TextAsset>("Moonmart/World");
            if (source == null || Media<Texture2D>("shop") == null)
            {
                Debug.LogError("Moonmart media is missing. Run Moonmart > Sync source art and audio in the Unity Editor.");
                enabled = false;
                return;
            }
            world = JsonUtility.FromJson<WorldData>(source.text);
            routes = world.regions.GroupBy(region => region.world)
                .ToDictionary(group => group.Key, group => new WorldRoute(group, world.overlap));
            regions = world.regions.ToDictionary(region => region.id);
            features = world.features.ToDictionary(feature => feature.id);
            entries = world.entries.ToDictionary(feature => feature.id);
            ShiftSave saved = null;
            try
            {
                if (PlayerPrefs.HasKey(SaveKey))
                    saved = JsonUtility.FromJson<ShiftSave>(PlayerPrefs.GetString(SaveKey));
            }
            catch (ArgumentException error) { Debug.LogWarning($"Couldn't read Moonmart's save: {error.Message}"); }

            shop = new Shop(world, saved, state =>
            {
                PlayerPrefs.SetString(SaveKey, JsonUtility.ToJson(state));
                PlayerPrefs.Save();
            });
            PrepareView();
            reducedMotion = PlayerPrefs.GetInt("Moonmart.ReducedMotion", 0) == 1;
            if (shop.State.enteredShop) Arrive("shop", new Vector2(715, 681));
            else Arrive("harbour", Entry("harbour"));
        }

        private void OnApplicationPause(bool paused)
        {
            if (paused && shop != null) shop.Persist();
        }

        private void OnApplicationQuit()
        {
            shop?.Persist();
        }

        private void Update()
        {
            if (panel == "start") return;
            if (Input.GetKeyDown(KeyCode.Escape))
            {
                SetPanel(panel == null ? "pause" : null);
                if (panel == "pause") shop.Persist();
                return;
            }
            if (panel == "pause") return;
            float dt = Mathf.Min(Time.deltaTime, .05f);
            clock += dt;
            sceneAge += dt;
            if (place == "train" && sceneAge >= RideSeconds && sceneAge - dt < RideSeconds)
            {
                Notify("Now stopped at " + regions[railDestination].name);
                Play("register");
            }
            if (brewing != null && clock >= brewUntil)
            {
                Notify(shop.Brew(brewing));
                brewing = null;
            }
            if (panel != null)
            {
                if (panel == "inspection" && Input.GetKeyDown(KeyCode.E)) AdvanceInspection();
                UpdateView(dt);
                return;
            }

            if (Input.GetKeyDown(KeyCode.J)) SetPanel("journal");
            else if (Input.GetKeyDown(KeyCode.M))
            {
                trainMap = IsRailRoute(place);
                SetPanel("map");
            }
            else if (Input.GetKeyDown(KeyCode.V)) wide = !wide;

            if (place == "shop")
            {
                shop.Tick(dt);
                TickCustomers(dt);
            }

            var direction = new Vector2(Axis(KeyCode.D, KeyCode.RightArrow, KeyCode.A, KeyCode.LeftArrow),
                Axis(KeyCode.S, KeyCode.DownArrow, KeyCode.W, KeyCode.UpArrow));
            moving = direction.sqrMagnitude > 0 && panel == null && brewing == null;
            running = Input.GetKey(KeyCode.LeftShift) || Input.GetKey(KeyCode.RightShift);
            if (moving)
            {
                var previousRegion = CurrentRegion;
                facing = (Mathf.RoundToInt(Mathf.Atan2(direction.y, direction.x) / (Mathf.PI / 4)) + 8) % 8;
                if (direction.x != 0) leftFacing = direction.x < 0;
                player += direction.normalized * ((running ? 390 : 300) * dt);
                player.x = Mathf.Clamp(player.x, route.First.left, route.First.right);
                var edges = route.Ground(player.x);
                player.y = Mathf.Clamp(player.y, edges.far, edges.near);
                if (previousRegion != CurrentRegion) Notify(CurrentRegion.name);
                if (clock >= stepAt)
                {
                    Play("step", .15f);
                    stepAt = clock + (running ? .25f : .36f);
                }
            }
            animationAge = moving ? animationAge + dt : 0;
            nearby = panel == null && brewing == null ? Nearest() : null;
            if (Input.GetKeyDown(KeyCode.E) && nearby != null) Interact(nearby);
            UpdateView(dt);
        }

        private static int Axis(KeyCode positive, KeyCode positiveAlt, KeyCode negative, KeyCode negativeAlt) =>
            (Input.GetKey(positive) || Input.GetKey(positiveAlt) ? 1 : 0) -
            (Input.GetKey(negative) || Input.GetKey(negativeAlt) ? 1 : 0);

        private Vector2 Entry(string id)
        {
            var region = regions[id];
            return new Vector2(region.WorldX(region.entry.x), region.entry.y);
        }

        private void Travel(string destination)
        {
            string from = place;
            Vector2 position;
            switch (destination)
            {
                case "street":
                    position = new Vector2(regions["street"].WorldX(from == "harbour" ? 320 : 540), 735);
                    break;
                case "harbour":
                    position = new Vector2(regions["harbour"].WorldX(1271), 694);
                    break;
                case "square":
                    var lane = regions["square"].points.First(point => point.id == "square/lane");
                    position = new Vector2(lane.x, lane.y + 45);
                    break;
                case "shop": position = from == "street" ? new Vector2(178, 628) : new Vector2(1466, 655); break;
                case "room": position = from == "platform" ? new Vector2(370, 735) : new Vector2(1387, 737); break;
                case "platform": position = new Vector2(from == "train" ? 845 : 1335, 744); break;
                case "train": position = new Vector2(215, 732); break;
                case "station": position = from == "between" ? new Vector2(1047, 719) : new Vector2(1165, 745); break;
                case "between": position = from == "shore" ? new Vector2(1370, 472) : new Vector2(231, 486); break;
                case "shore": position = from == "grove" ? new Vector2(1093, 660) : new Vector2(243, 648); break;
                case "grove": position = from == "crossing" ? new Vector2(1417, 709) : new Vector2(306, 627); break;
                case "crossing": position = from == "reach" ? new Vector2(1155, 674) : new Vector2(278, 665); break;
                case "reach": position = new Vector2(365, 664); break;
                default: position = Entry(destination); break;
            }
            SetPanel(null);
            Arrive(destination, position);
            Play(IsRailRoute(destination) || destination == "room" ? "magic" : "door");
        }

        private void Arrive(string destination, Vector2 position)
        {
            place = regions[destination].world;
            route = routes[place];
            player = position;
            sceneAge = 0;
            moving = false;
            facing = destination == "harbour" || destination == "room" || destination == "platform" || destination == "station" ? 4 : 0;
            leftFacing = facing == 4;
            petUntil = 0;
            effect = null;
            nearby = null;
            if (destination == "shop") shop.Enter();
            SetScenery();
            UpdateView(1);
            Notify(regions[destination].name);
        }

        private Point Nearest()
        {
            Point best = null;
            float distance = 122 * 122;
            foreach (var point in route.Points)
            {
                if (!Available(point)) continue;
                float gap = (player - new Vector2(point.x, point.y)).sqrMagnitude;
                if (gap >= distance) continue;
                best = point;
                distance = gap;
            }
            if (best != null) return best;
            if (place == "shop" && (player - CatPosition()).sqrMagnitude < 90 * 90 && !Guiding)
                return new Point { id = "pet", label = "Pet Miso", x = CatPosition().x, y = CatPosition().y };
            foreach (var local in Locals)
            {
                if (local.world != place || (player - LocalPosition(local)).sqrMagnitude >= 100 * 100) continue;
                string name = shop.Visitors.TryGetValue(local.actor, out var visitor) ? visitor.name : "Beckett";
                return new Point { id = "talk/" + local.actor, label = "Talk to " + name };
            }
            return null;
        }

        private bool Available(Point point)
        {
            if (!string.IsNullOrEmpty(point.lantern)) return !shop.State.shoreLanterns.Contains(point.lantern);
            switch (point.id)
            {
                case "harbour/parcel": return !shop.Has("parcel");
                case "street/post": return Parcel;
                case "shop/threshold": return shop.Has("threshold");
                case "room/ledger": return !shop.Has("photograph");
                case "room/pip": return shop.Has("photograph");
                case "room/platform":
                case "platform/conductor": return shop.Has("pipMemory");
                case "platform/timetable": return shop.Has("conductor");
                case "train/door": return sceneAge >= RideSeconds;
                default: return true;
            }
        }

        private bool Guiding => shop.Has("threshold") && !shop.Has("ledger");
        private static bool IsRailRoute(string id) =>
            id == "platform" || id == "train" || id == "station" || id == "between" ||
            id == "shore" || id == "grove" || id == "crossing" || id == "reach";

        private string Prompt(Point point)
        {
            if (point.id == "shop/register")
            {
                if (shop.ReceiptReady) return "Inspect the receipt from 1974";
                if (shop.Closed) return "Read the shift summary";
                if (Ready != null) return "Serve " + Ready.visitor.name;
                if (!shop.Open) return "Prepare to open";
            }
            if (point.id == "room/ledger" && shop.Has("ledger")) return "Inspect the photograph inside the ledger";
            if (point.id == "train/door") return "Step onto " + regions[railDestination].name;
            return point.label;
        }

        private void Interact(Point point)
        {
            moving = false;
            if (!string.IsNullOrEmpty(point.destination)) { Travel(point.destination); return; }
            if (!string.IsNullOrEmpty(point.feature)) { Inspect(features[point.feature]); return; }
            if (!string.IsNullOrEmpty(point.lantern))
            {
                shop.Light(point.lantern);
                Notify(shop.State.shoreLanterns.Count == 3 ? "The quay is lit" : "The lantern catches");
                Play("magic");
                return;
            }
            if (point.id.StartsWith("talk/", StringComparison.Ordinal))
            {
                string id = point.id.Substring(5);
                shop.Visitors.TryGetValue(id, out var person);
                Inspect(new Feature { title = person?.name ?? "Beckett", detail = person?.line ?? "The fish are quiet tonight. I’ll give them another minute." });
                return;
            }
            switch (point.id)
            {
                case "street/door": Travel("shop"); break;
                case "street/post": shop.Discover("delivery"); Notify("Parcel delivered"); Play("bookFlip1"); break;
                case "harbour/parcel":
                    shop.Discover("parcel");
                    Inspect(new Feature { title = "Sabine", detail = "Would you take this to Mara? She’s still at the post office." });
                    break;
                case "shop/exit": Travel("street"); break;
                case "shop/threshold": Travel("room"); break;
                case "shop/shelf": SetPanel("stock"); break;
                case "shop/kettle": SetPanel("kettle"); break;
                case "shop/register":
                    if (shop.ReceiptReady) Discover("receipt");
                    else SetPanel(shop.Closed ? "summary" : Ready != null ? "checkout" : "register");
                    break;
                case "pet": petX = CatPosition().x; petUntil = clock + 1.9f; Notify("Miso leans into your hand."); break;
                case "room/exit": Travel("shop"); break;
                case "room/ledger": Discover(shop.Has("ledger") ? "photograph" : "ledger"); break;
                case "room/pip":
                    if (shop.Has("pipMemory")) Inspect(entries["pipMemory"]);
                    else SetPanel("pip");
                    break;
                case "room/platform": Travel("platform"); break;
                case "platform/exit": Travel("room"); break;
                case "platform/conductor": shop.Discover("conductor"); SetPanel("conductor"); break;
                case "platform/timetable": Discover("timetable"); break;
                case "train/door": Travel(railDestination); break;
                case "station/board": BoardTrain(); break;
                case "between/gate": Travel("station"); break;
                case "shore/gate": Travel("between"); break;
            }
        }

        private void BoardTrain()
        {
            railDestination = place == "station" ? "platform" : "station";
            Travel("train");
            Notify("Next stop · " + regions[railDestination].name);
        }

        private void Discover(string id)
        {
            shop.Discover(id);
            Inspect(entries[id]);
        }

        private void Inspect(Feature feature)
        {
            inspection = feature;
            inspectionAt = clock;
            fullInspection = reducedMotion;
            SetPanel("inspection");
            Play("bookFlip1");
        }

        private void AdvanceInspection()
        {
            if (InspectionLength < inspection.detail.Length) fullInspection = true;
            else SetPanel(null);
        }

        private int InspectionLength => fullInspection ? inspection.detail.Length :
            Mathf.Min(inspection.detail.Length, Mathf.FloorToInt((clock - inspectionAt) * 43));

        private void ApplyInspectionAction()
        {
            if (!string.IsNullOrEmpty(inspection.destination)) { Travel(inspection.destination); return; }
            effect = inspection.id;
            effectAt = clock;
            switch (effect)
            {
                case "grovePool": Notify("A ripple breaks up the reflection."); break;
                case "crossingChime": Notify("Pip hums the note back. The gate answers."); break;
                case "reachBell": Notify("Pip rings the rainbell. The lanterns answer across the river."); break;
            }
            Play("magic");
            SetPanel(null);
        }

        private void Notify(string message)
        {
            toast = message;
            toastUntil = clock + 3;
        }

        private void SetPanel(string next)
        {
            if (panel == "pause" && next != "pause")
            {
                music.UnPause();
                rain.UnPause();
            }
            else if (next == "pause")
            {
                music.Pause();
                rain.Pause();
            }
            panel = next;
            note = null;
            scroll = Vector2.zero;
            if (next == "checkout")
            {
                scanned.Clear();
                packing = null;
            }
        }

        private sealed class Customer
        {
            public Visitor visitor;
            public Vector2 position = new Vector2(179, 620);
            public Vector2[] path;
            public int step;
            public float delay, age;
            public bool leaving, moving, left;
            public SpriteRenderer sprite;
        }

        private Customer Ready => queue.Count > 0 && !queue[0].moving ? queue[0] : null;

        private void TickCustomers(float dt)
        {
            foreach (var visit in shop.State.roster)
            {
                if (!shop.Open || visit.at > shop.State.minutes || shop.Served(visit.id) ||
                    !shop.Visitors.TryGetValue(visit.id, out var visitor) || !arrived.Add(visit.id)) continue;
                float target = visitor.items[0] == "strawberry_milk" ? 365 : visitor.items[0] == "bread" || visitor.items[0] == "biscuits" ? 620 : 925;
                customers.Add(new Customer
                {
                    visitor = visitor,
                    path = new[] { new Vector2(338, 659), new Vector2(target, 574) },
                    delay = visitor.id == "pip" ? 2.2f : 3.4f
                });
                Play("door", .4f);
            }
            foreach (var customer in customers)
            {
                customer.age += dt;
                if (customer.step < customer.path.Length)
                {
                    if (Move(customer, customer.path[customer.step], dt)) customer.step++;
                    continue;
                }
                if (customer.leaving) continue;
                if (customer.delay > 0) { customer.delay -= dt; continue; }
                if (!queue.Contains(customer)) queue.Add(customer);
                int index = queue.IndexOf(customer);
                Move(customer, new Vector2(1170 - index * 102, 646 + index * 13), dt);
            }
            for (int i = customers.Count - 1; i >= 0; i--)
            {
                var customer = customers[i];
                if (!customer.leaving || customer.step < customer.path.Length) continue;
                if (customer.sprite != null) Destroy(customer.sprite.gameObject);
                customers.RemoveAt(i);
            }
        }

        private static bool Move(Customer customer, Vector2 destination, float dt)
        {
            var position = Vector2.MoveTowards(customer.position, destination, 132 * dt);
            var delta = position - customer.position;
            customer.moving = delta.sqrMagnitude > 0;
            if (Mathf.Abs(delta.x) > .01f) customer.left = delta.x < 0;
            customer.position = position;
            return position == destination;
        }

        private void Leave(Customer customer)
        {
            customer.leaving = true;
            customer.step = 0;
            customer.path = new[] { new Vector2(684, 730), new Vector2(175, 630) };
        }

        private void Pay(Customer customer, string tender)
        {
            note = shop.Sell(customer.visitor, scanned, packing, tender);
            if (note != null) return;
            queue.RemoveAt(0);
            Leave(customer);
            SetPanel(null);
            Play("register");
            Notify("Order served to " + customer.visitor.name + ".");
        }
    }
}



