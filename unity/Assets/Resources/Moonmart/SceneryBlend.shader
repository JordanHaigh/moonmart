Shader "Moonmart/Scenery Blend"
{
    Properties
    {
        [PerRendererData] _MainTex ("Painting", 2D) = "white" {}
        _Fade ("Left and right fade", Vector) = (0.2, 0.2, 0, 0)
    }
    SubShader
    {
        Tags { "Queue"="Transparent" "RenderType"="Transparent" }
        Cull Off
        ZWrite Off
        Blend SrcAlpha OneMinusSrcAlpha
        Pass
        {
            CGPROGRAM
            #pragma vertex Vert
            #pragma fragment Frag
            #include "UnityCG.cginc"

            struct VertexData { float4 vertex : POSITION; float2 uv : TEXCOORD0; };
            struct FragmentData { float4 vertex : SV_POSITION; float2 uv : TEXCOORD0; };
            sampler2D _MainTex;
            float4 _Fade;

            FragmentData Vert(VertexData input)
            {
                FragmentData output;
                output.vertex = UnityObjectToClipPos(input.vertex);
                output.uv = input.uv;
                return output;
            }

            fixed4 Frag(FragmentData input) : SV_Target
            {
                fixed4 color = tex2D(_MainTex, input.uv);
                color.a *= smoothstep(0, _Fade.x, input.uv.x) *
                    smoothstep(0, _Fade.y, 1 - input.uv.x);
                return color;
            }
            ENDCG
        }
    }
}
