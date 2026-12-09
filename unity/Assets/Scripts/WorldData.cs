using System;

namespace Moonmart
{
    [Serializable]
    public sealed class WorldData
    {
        public Region[] regions;
        public Feature[] features, entries;
        public Actor[] actors;
        public Placeable[] placeables;
        public Product[] products;
        public Visitor[] visitors;
        public MediaFile[] media;
        public float overlap, joinMargin;
    }

    [Serializable]
    public sealed class Point
    {
        public string id, label, feature, destination, lantern;
        public float x, y, lampY;
    }

    [Serializable]
    public sealed class Region
    {
        public string id, world, name, image, join, note;
        public float start, width, sceneWidth, source, zoom, left, right, far, near;
        public bool mirror;
        public Point entry;
        public PathEdge[] path;
        public Point[] points;

        public float WorldX(float x) => start + (mirror ? 1 - x / source : x / source) * width;
    }

    [Serializable]
    public sealed class PathEdge
    {
        public float x, far, near;
    }

    [Serializable]
    public sealed class Feature
    {
        public string id, title, detail, image, action, destination, accent, effect;
        public float accentX, accentY, accentWidth;
    }

    [Serializable]
    public sealed class Actor
    {
        public string id;
        public Clip[] clips;
    }

    [Serializable]
    public sealed class Clip
    {
        public string name, image;
        public float referenceHeight, bob, fps;
        public bool mirror, loop;
        public Frame[] frames;
    }

    [Serializable]
    public sealed class Frame
    {
        public float x, y, w, h, px, py;
    }

    [Serializable]
    public sealed class Product
    {
        public string id, name, ingredient;
        public int price, cost, capacity, initial;
    }

    [Serializable]
    public sealed class Visitor
    {
        public string id, name, packing, line;
        public string[] items;
        public bool supernatural;
    }

    [Serializable]
    public sealed class Placeable
    {
        public string id, label;
        public bool character;
        public float height;
    }

    [Serializable]
    public sealed class Placement
    {
        public string place, kind, animation;
        public float x, y;
    }

    [Serializable]
    public sealed class PlacementLayout
    {
        public int version;
        public Placement[] placements;
    }

    [Serializable]
    public sealed class MediaFile
    {
        public string id, file;
    }
}


