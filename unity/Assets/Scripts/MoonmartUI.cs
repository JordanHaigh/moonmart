using System;
using System.Linq;
using UnityEngine;

namespace Moonmart
{
    public sealed partial class MoonmartGame
    {
        private static readonly Color Cream = new Color(.99f, .92f, .82f);
        private static readonly Color Gold = new Color(.99f, .76f, .49f);
        private static readonly Color PanelColor = new Color(.13f, .085f, .19f, .96f);
        private static readonly string[] TownMap =
            { "street", "square", "lane", "homes", "riverside", "railway", "wood", "ruins", "harbour", "lighthouse" };
        private static readonly string[] RailMap =
            { "platform", "train", "station", "between", "shore", "grove", "crossing", "reach" };
        private Vector2 scroll;
        private GUIStyle heading, label, small, button, centered;
        private Texture2D buttonPaint;
        private string mapSelection;

        private void OnGUI()
        {
            if (shop == null || viewport.width <= 0) return;
            if (heading == null) PrepareStyles();
            var matrix = GUI.matrix;
            var color = GUI.color;
            GUI.matrix = Matrix4x4.TRS(new Vector3(viewport.x, viewport.y, 0), Quaternion.identity,
                new Vector3(viewport.width / Width, viewport.height / Height, 1));
            GUI.BeginGroup(new Rect(0, 0, Width, Height));

            if (panel == "start")
            {
                DrawFull("pause_illustration_bellwether");
                Block(new Rect(480, 245, 640, 405), PanelColor);
                GUI.Label(new Rect(523, 288, 550, 90), "Moonmart", heading);
                GUI.Label(new Rect(523, 390, 550, 40), "The Missing Receipt", label);
                if (GUI.Button(new Rect(523, 509, 554, 59), "Start the night shift", button)) Begin();
            }
            else if (panel == "inspection")
            {
                DrawInspection();
            }
            else if (panel != null)
            {
                DrawPanel();
            }
            else
            {
                DrawHud();
            }

            GUI.EndGroup();
            GUI.matrix = matrix;
            GUI.color = color;
        }

        private void PrepareStyles()
        {
            var font = Media<Font>("Nunito-Variable") ?? GUI.skin.font;
            heading = new GUIStyle(GUI.skin.label) { font = font, fontSize = 44, fontStyle = FontStyle.Bold };
            heading.normal.textColor = Cream;
            label = new GUIStyle(GUI.skin.label) { font = font, fontSize = 25, wordWrap = true };
            label.normal.textColor = Cream;
            small = new GUIStyle(label) { fontSize = 21 };
            small.normal.textColor = Gold;
            centered = new GUIStyle(small) { alignment = TextAnchor.MiddleCenter };
            buttonPaint = Media<Texture2D>("button_plum");
            button = new GUIStyle(GUI.skin.button)
            {
                font = font, fontSize = 23, wordWrap = true,
                padding = new RectOffset(16, 16, 5, 5)
            };
            button.normal.textColor = Cream;
            button.hover.textColor = Gold;
            button.active.textColor = Gold;
            if (buttonPaint != null)
            {
                button.border = new RectOffset(20, 20, 20, 20);
                button.normal.background = buttonPaint;
                button.hover.background = buttonPaint;
                button.active.background = buttonPaint;
            }
        }

        private static void Block(Rect bounds, Color color)
        {
            Color previous = GUI.color;
            GUI.color = color;
            GUI.DrawTexture(bounds, Texture2D.whiteTexture);
            GUI.color = previous;
        }

        private void DrawFull(string name)
        {
            var texture = Media<Texture2D>(name);
            if (texture != null) GUI.DrawTexture(new Rect(0, 0, Width, Height), texture, ScaleMode.ScaleAndCrop);
        }

        private void DrawHud()
        {
            Block(new Rect(36, 32, 410, place == "shop" ? 140 : 100), PanelColor);
            GUI.Label(new Rect(56, 49, 370, 34), CurrentRegion.name, label);
            GUI.Label(new Rect(56, 88, 370, 30), $"Night {shop.State.night} · {shop.Day}   |   {shop.State.coins}c   ◇ {shop.State.tokens}", small);
            if (place == "shop")
            {
                int time = (int)shop.State.minutes;
                string status = shop.Open ? time < 60 ? $"12:{time:00} AM" : $"{time / 60}:{time % 60:00} AM" :
                    shop.Closed ? "Closed for the night" : "Preparing to open";
                GUI.Label(new Rect(56, 126, 370, 32), status, small);
            }

            if (GUI.Button(new Rect(1170, 38, 132, 51), "Journal  J", button)) SetPanel("journal");
            if (GUI.Button(new Rect(1310, 38, 106, 51), "Map  M", button))
            {
                trainMap = IsRailRoute(place);
                SetPanel("map");
            }
            if (GUI.Button(new Rect(1424, 38, 140, 51), "Pause  Esc", button))
            {
                shop.Persist();
                SetPanel("pause");
            }

            if (place == "shop")
            {
                string display = string.Join("   ·   ", world.products.Where(p => shop.Quantity(p.id).display > 0)
                    .Select(p => $"{p.name} ×{shop.Quantity(p.id).display}"));
                if (!string.IsNullOrEmpty(display))
                {
                    Block(new Rect(36, 785, 830, 79), PanelColor);
                    GUI.Label(new Rect(56, 795, 790, 28), "On display", small);
                    GUI.Label(new Rect(56, 826, 790, 34), display, small);
                }
            }
            if (clock < toastUntil)
            {
                Block(new Rect(410, 182, 780, 53), PanelColor);
                GUI.Label(new Rect(420, 185, 760, 46), toast, centered);
            }
            if (nearby != null)
            {
                var screen = view.WorldToViewportPoint(Location(player));
                float x = Mathf.Clamp(screen.x * Width - 240, 42, Width - 522);
                float y = Mathf.Clamp((1 - screen.y) * Height - 235, 242, 720);
                if (GUI.Button(new Rect(x, y, 480, 52), "E   " + Prompt(nearby), button)) Interact(nearby);
            }
            if (effect != null && !reducedMotion && clock - effectAt < 2)
                DrawRipple();

            if (place == "shore")
                foreach (var lantern in route.Points.Where(point => shop.State.shoreLanterns.Contains(point.lantern)))
                {
                    var screen = view.WorldToViewportPoint(Location(new Vector2(lantern.x, lantern.lampY)));
                    GUI.Label(new Rect(screen.x * Width - 22, (1 - screen.y) * Height - 24, 44, 48), "✦", centered);
                }
        }

        private void DrawRipple()
        {
            Vector2 target = effect == "grovePool" ? new Vector2(1331, 500) :
                effect == "reachBell" ? new Vector2(1894, 558) : new Vector2(1232, 463);
            var screen = view.WorldToViewportPoint(Location(target));
            var texture = Media<Texture2D>("inspection_ripples");
            if (texture == null) return;
            float progress = (clock - effectAt) / 2;
            float span = 80 + progress * 230;
            var previous = GUI.color;
            GUI.color = new Color(1, 1, 1, 1 - progress);
            GUI.DrawTexture(new Rect(screen.x * Width - span / 2, (1 - screen.y) * Height - span / 5, span, span * .4f), texture);
            GUI.color = previous;
        }

        private void DrawInspection()
        {
            if (!string.IsNullOrEmpty(inspection.image)) DrawInspectionArt();
            int length = InspectionLength;
            bool complete = length == inspection.detail.Length;
            Block(new Rect(145, 585, 1310, 276), PanelColor);
            GUI.Label(new Rect(185, 594, 1190, 59), inspection.title, heading);
            GUI.Label(new Rect(185, 651, 1210, 148), inspection.detail.Substring(0, length), label);
            if (GUI.Button(new Rect(1194, 800, 211, 45), complete ? "Continue  E" : "Show text  E", button)) AdvanceInspection();
            if (complete && !string.IsNullOrEmpty(inspection.action) && GUI.Button(new Rect(185, 800, 480, 45), inspection.action, button))
                ApplyInspectionAction();
        }

        private void DrawInspectionArt()
        {
            var plate = Media<Texture2D>(inspection.image);
            if (plate == null) return;
            float age = reducedMotion ? 0 : clock - inspectionAt;
            float scale = Mathf.Max(Width / plate.width, Height / plate.height) * (1.025f + .026f * (1 - Mathf.Exp(-age * .32f)));
            float w = plate.width * scale, h = plate.height * scale;
            float left = (Width - w) / 2, top = (Height - h) / 2;
            GUI.DrawTexture(new Rect(left, top, w, h), plate);
            if (reducedMotion) return;
            var accent = Media<Texture2D>(inspection.accent);
            if (accent == null) return;
            float x = left + inspection.accentX * w, y = top + inspection.accentY * h;
            var color = GUI.color;
            int layers = inspection.accent == "inspection_flame" ? 1 : 3;
            for (int i = 0; i < layers; i++)
            {
                float phase = (age * .31f + i / 3f) % 1;
                float span = inspection.accentWidth * Width * (.50f + phase * .50f);
                float rise = inspection.effect == "petals" ? (phase - .5f) * 130 : i * 11;
                float alpha = layers == 1 ? .77f + .15f * Mathf.Sin(age * 7) : Mathf.Sin(phase * Mathf.PI) * .42f;
                float tall = span * accent.height / accent.width;
                GUI.color = new Color(1, 1, 1, alpha);
                GUI.DrawTexture(new Rect(x + (i - (layers - 1) / 2f) * 28 - span / 2, y + rise - tall / 2, span, tall), accent);
            }
            GUI.color = color;
        }

        private string PanelTitle() => panel switch
        {
            "stock" => "Stockroom and deliveries",
            "kettle" => "The kettle",
            "register" => "The register",
            "checkout" => Ready == null ? "The register" : $"{Ready.visitor.name}’s order",
            "summary" => "Shift summary",
            "journal" => "Midnight Journal",
            "map" => trainMap ? "The Between" : "Bellwether",
            "pip" => "Pip",
            "conductor" => "The Conductor",
            _ => "Paused"
        };

        private void DrawPanel()
        {
            Block(new Rect(0, 0, Width, Height), new Color(.04f, .02f, .075f, .65f));
            Block(new Rect(284, 63, 1032, 774), PanelColor);
            GUILayout.BeginArea(new Rect(328, 94, 944, 709));
            GUILayout.BeginHorizontal();
            GUILayout.Label(PanelTitle(), heading, GUILayout.ExpandWidth(true));
            bool close = GUILayout.Button(panel == "pause" ? "Resume" : "Close", button, GUILayout.Width(137), GUILayout.Height(46));
            GUILayout.EndHorizontal();
            GUILayout.Space(18);
            scroll = GUILayout.BeginScrollView(scroll, GUILayout.ExpandHeight(true));
            switch (panel)
            {
                case "stock": DrawStock(); break;
                case "kettle": DrawKettle(); break;
                case "register": DrawRegister(); break;
                case "checkout": DrawCheckout(); break;
                case "summary": DrawSummary(); break;
                case "journal": DrawJournal(); break;
                case "map": DrawMap(); break;
                case "pip": DrawPip(); break;
                case "conductor": DrawConductor(); break;
                case "pause": DrawPause(); break;
            }
            if (!string.IsNullOrEmpty(note)) GUILayout.Label(note, small);
            GUILayout.EndScrollView();
            GUILayout.EndArea();
            if (close) SetPanel(null);
        }

        private bool Button(string text, bool enabled = true, float width = 0)
        {
            bool before = GUI.enabled;
            GUI.enabled = before && enabled;
            bool clicked = width > 0 ? GUILayout.Button(text, button, GUILayout.Width(width), GUILayout.MinHeight(46)) :
                GUILayout.Button(text, button, GUILayout.MinHeight(46));
            GUI.enabled = before;
            return clicked;
        }

        private void DrawStock()
        {
            GUILayout.Label($"{shop.State.coins} coins", small);
            foreach (var product in world.products.Where(p => p.cost > 0))
            {
                var row = shop.Quantity(product.id);
                GUILayout.BeginHorizontal();
                GUILayout.BeginVertical();
                GUILayout.Label(product.name, label);
                GUILayout.Label($"{row.display}/{product.capacity} on display · {row.reserve} in storage", small);
                GUILayout.EndVertical();
                if (Button("Restock", !shop.Closed && row.reserve > 0 && row.display < product.capacity, 160)) note = shop.Restock(product);
                if (Button($"Order · {product.cost}c", !shop.Closed && shop.State.coins >= product.cost && row.reserve < product.capacity * 2, 180))
                    note = shop.Order(product);
                GUILayout.EndHorizontal();
                GUILayout.Space(12);
            }
        }

        private void DrawKettle()
        {
            foreach (var recipe in world.products.Where(p => p.cost == 0))
            {
                string issue = shop.BrewIssue(recipe);
                GUILayout.Label(recipe.name, label);
                GUILayout.Label(issue ?? $"{shop.Quantity(recipe.id).display}/{recipe.capacity} cups ready", small);
                if (Button("Brew", issue == null, 240))
                {
                    brewing = recipe;
                    brewUntil = clock + 1.82f;
                    facing = 1;
                    SetPanel(null);
                    Play("cup_sound");
                }
                GUILayout.Space(18);
            }
        }

        private void DrawRegister()
        {
            if (!shop.Open)
            {
                GUILayout.Label("Stock the displays and brew tea before you turn the sign.", label);
                if (Button("Open Moonmart", true, 310))
                {
                    shop.StartShift();
                    SetPanel(null);
                    Notify("Moonmart is open. Customers are on their way.");
                    Play("door");
                }
            }
            else
            {
                GUILayout.Label($"{shop.State.transactions.Count} orders served", label);
                if (!shop.CanClose) GUILayout.Label("Serve one customer to close early, or stay open until 5:30 AM.", small);
                if (Button("Close the shift", shop.CanClose, 310))
                {
                    shop.Close();
                    foreach (var customer in customers)
                        if (!customer.leaving) Leave(customer);
                    queue.Clear();
                    SetPanel("summary");
                }
            }
            GUILayout.Space(22);
            if (Button(shop.State.clean ? "Counter cleaned" : "Wipe the counter", !shop.State.clean, 310)) shop.Clean();
        }

        private void DrawCheckout()
        {
            var customer = Ready;
            if (customer == null) return;
            var visitor = customer.visitor;
            GUILayout.Label(visitor.line, label);
            GUILayout.Space(16);
            foreach (var item in visitor.items)
            {
                int scannedCount = scanned.Count(id => id == item);
                int required = visitor.items.Count(id => id == item);
                int display = shop.Quantity(item).display;
                GUILayout.BeginHorizontal();
                GUILayout.Label(shop.Products[item].name, label, GUILayout.Width(440));
                GUILayout.Label($"{scannedCount}/{required} scanned · {display} ready", small, GUILayout.Width(265));
                if (Button("Scan", scannedCount < required && scannedCount < display, 145)) { scanned.Add(item); Play("register", .22f); }
                GUILayout.EndHorizontal();
            }
            GUILayout.Space(20);
            GUILayout.Label("Packing preference · " + BagLabel(visitor.packing), small);
            GUILayout.BeginHorizontal();
            foreach (var bag in new[] { "paper", "careful", "reusable" })
                if (Button((packing == bag ? "✓ " : "") + BagLabel(bag), true, 230)) packing = bag;
            GUILayout.EndHorizontal();
            GUILayout.Space(20);
            bool canPay = scanned.Count == visitor.items.Length && packing != null;
            int price = visitor.items.Sum(item => shop.Products[item].price);
            GUILayout.BeginHorizontal();
            if (visitor.supernatural)
            {
                if (Button($"Take {(price + 3) / 4} Moon Tokens", canPay, 270)) Pay(customer, "moon");
            }
            else
            {
                if (Button($"Cash · {price}c", canPay, 207)) Pay(customer, "cash");
                if (Button($"Card · {price}c", canPay, 207)) Pay(customer, "card");
            }
            GUILayout.EndHorizontal();
            GUILayout.Space(14);
            if (Button("Register options", true, 280)) SetPanel("register");
            if (queue.Count > 1 && Button("Serve another first", true, 280))
            {
                queue.RemoveAt(0);
                queue.Add(customer);
                SetPanel(null);
            }
        }

        private static string BagLabel(string bag) =>
            bag == "paper" ? "Paper bag" : bag == "careful" ? "Careful wrap" : "Reusable bag";

        private void DrawSummary()
        {
            var sales = shop.State.transactions;
            GUILayout.Label($"Night {shop.State.night} · {shop.Day}", small);
            GUILayout.Label($"Orders served   {sales.Count}", label);
            GUILayout.Label($"Coins earned   {sales.Where(sale => sale.tender != "moon").Sum(sale => sale.total)}", label);
            GUILayout.Label($"Moon Tokens   {sales.Where(sale => sale.tender == "moon").Sum(sale => sale.total)}", label);
            GUILayout.Label($"Supplier spending   {shop.State.spending}c", label);
            GUILayout.Label($"Packed to preference   {sales.Count(sale => sale.preferred)}", label);
            GUILayout.Space(24);
            if (!Button("Start the next night", true, 340)) return;
            shop.NextNight();
            foreach (var customer in customers)
                if (customer.sprite != null) Destroy(customer.sprite.gameObject);
            customers.Clear();
            queue.Clear();
            arrived.Clear();
            SetPanel(null);
            Notify($"Night {shop.State.night} · {shop.Day}");
        }

        private void DrawJournal()
        {
            string lead = shop.Has("timetable") ? "Ask the Conductor to board the Lastlight Express." :
                shop.Has("conductor") ? "Read the Empty Timetable." :
                shop.Has("pipMemory") ? "Follow the thirteenth chime to the Midnight Platform." :
                shop.Has("photograph") ? "Show Pip the photograph." :
                shop.Has("ledger") ? "Check the ledger again." :
                shop.Has("threshold") ? "Follow Miso to the Hidden Midnight Room." :
                shop.Has("receipt") ? "Watch Miso at closing from Night 5." :
                shop.Has("pip") ? "Watch the till for a receipt from 1974." : "Serve strawberry milk to Pip.";
            GUILayout.Label(lead, label);
            DrawPanelImage("midnight_journal", 246);
            foreach (var entry in world.entries.Where(entry => shop.Has(entry.id)))
                if (Button(entry.title, true, 430)) Inspect(entry);
            foreach (var bond in shop.State.bonds)
                GUILayout.Label(shop.Visitors[bond.id].name + " · " + bond.value, small);
        }

        private void DrawMap()
        {
            GUILayout.BeginHorizontal();
            if (Button("Bellwether", trainMap, 240)) { trainMap = false; mapSelection = null; }
            if (Button("The Between", !trainMap && (shop.Has("timetable") || IsRailRoute(place)), 240))
            {
                trainMap = true;
                mapSelection = null;
            }
            GUILayout.EndHorizontal();
            DrawPanelImage(trainMap ? "between_map" : "bellwether_overworld_map", 319);
            GUILayout.Label("You are here · " + CurrentRegion.name, small);
            var landmarks = trainMap ? RailMap : TownMap;
            for (int i = 0; i < landmarks.Length; i += 3)
            {
                GUILayout.BeginHorizontal();
                for (int j = i; j < Math.Min(i + 3, landmarks.Length); j++)
                {
                    var region = regions[landmarks[j]];
                    if (Button(region.name, true, 290)) mapSelection = region.id;
                }
                GUILayout.EndHorizontal();
            }
            if (mapSelection != null)
            {
                var selected = regions[mapSelection];
                GUILayout.Label(selected.note ?? selected.name, label);
            }
        }

        private static void DrawPanelImage(string image, float height)
        {
            var texture = Media<Texture2D>(image);
            if (texture == null) return;
            Rect bounds = GUILayoutUtility.GetRect(880, height);
            GUI.DrawTexture(bounds, texture, ScaleMode.ScaleToFit);
        }

        private void DrawPip()
        {
            GUILayout.Label("Pip looks at the photograph. The crescent in the old door catches the light.", label);
            if (Button("Sit with Pip", true, 290)) Discover("pipMemory");
        }

        private void DrawConductor()
        {
            GUILayout.Label(shop.Has("timetable") ? "The Lastlight is ready to leave." : "Read the timetable at the booth.", label);
            if (Button("Board the Lastlight Express", shop.Has("timetable"), 430)) BoardTrain();
        }

        private void DrawPause()
        {
            DrawPanelImage("pause_illustration_bellwether", 328);
            GUILayout.Label("WASD or arrows  Walk   ·   Shift  Run   ·   E  Interact", label);
            GUILayout.Label("J  Journal   ·   M  Map   ·   V  Camera   ·   Esc  Pause", label);
            GUILayout.Space(16);
            if (Button(reducedMotion ? "Reduced motion · On" : "Reduced motion · Off", true, 350))
            {
                reducedMotion = !reducedMotion;
                PlayerPrefs.SetInt("Moonmart.ReducedMotion", reducedMotion ? 1 : 0);
                PlayerPrefs.Save();
            }
        }
    }
}

