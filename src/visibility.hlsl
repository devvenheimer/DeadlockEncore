// Encore DX11 hero visibility. The builder supplies register and pass definitions.
struct Instance {
    uint color;
    uint transform;
    uint previous;
    uint cache;
    uint prevCache;
    uint flags;
    uint specific;
    float opaqueFade;
};
StructuredBuffer<Instance> instances : register(INST);
#ifdef HAS_XFORM
struct Transform { float4 x, y, z; };
StructuredBuffer<Transform> transforms : register(XFORM);
float3 origin(uint t) {
    Transform m = transforms[t];
    return float3(m.x.w, m.y.w, m.z.w);
}
uint eff_xform(Instance inst) {
    bool skinned = ((inst.flags >> 16) & 0xf) == 1;
    return skinned ? (inst.transform + 2u) : inst.transform;
}
#endif
cbuffer Material : register(b0) {
    float3 jitterA : packoffset(JA);
    float speedA : packoffset(JS);
    float3 jitterB : packoffset(JB);
#ifdef COLOR_PASS
    float2 firstOrigin : packoffset(FIRST);
    float2 secondOrigin : packoffset(SECOND);
#endif
};

bool match_gb(uint gb, uint3 own) {
    return gb != 0 && (gb == own.x || gb == own.y || gb == own.z);
}
bool own_helper(uint rgb, uint3 own) {
    // Helper m_ConstantColor = [b, g, 255, 255] -> 0xBBGGRR = (0xff << 16) | (g << 8) | b
    uint gb = ((rgb & 0xff) << 8) | ((rgb >> 8) & 0xff);
    return (rgb >> 16) == 0xff && match_gb(gb, own);
}

uint main(uint id : TEXCOORD13) : TEXCOORD0 {
    uint result = 0;
    // The dancing copy must remain visible even if it inherits a hide tint.
    [branch] if (all(float4(jitterA.xy, jitterB.xy) == float4(0.15625, 0.28125, 0.46875, 0.40625))) {
        result = 2;
    } else {
        Instance self = instances[id];
        uint rgb = self.color & 0xffffff;
        // Unclamped tagged hero original (0.34375 = 11/32 in [-0.5, 0.5]).
        bool has_owner_tag = all(float4(jitterA.xy, jitterB.xy) == float4(0.15625, 0.28125, 0.46875, 0.34375));
        uint3 own = (uint3)round(float3(jitterA.z * 131072.0, jitterB.z * 131072.0, speedA * 2048.0));
        bool owner_valid = has_owner_tag && (own.x != 0 || own.y != 0 || own.z != 0);

        bool primary = (rgb == 0x03fe01);
        bool is_helper = owner_valid && own_helper(rgb, own);
#ifdef COLOR_PASS
        bool color_tagged = all(float4(firstOrigin, secondOrigin) == float4(1.0, 0.5, 0.5, 0.0));
        bool color_copy = color_tagged && !has_owner_tag &&
            (self.color >> 24) == 254 && (rgb & 0xff) == 0xff && rgb != 0xffffff;
        bool can_search = owner_valid || color_tagged;
#else
        bool color_copy = false;
        bool can_search = owner_valid;
#endif
        if (primary || is_helper) {
            result = 1;
        } else if (color_copy) {
            result = 2;
        } else [branch] if (can_search) {
            uint count, stride;
            instances.GetDimensions(count, stride);
            uint last = count - 1;

            // Search each neighbor once, including markers 128 slots away.
            uint first = id - min(id, 128u);
            uint end = min(last, id + 128u);
            bool valid_xform = self.transform != 0 && self.transform != 0xffffffff;
#ifdef HAS_XFORM
            uint matrices, tstride;
            transforms.GetDimensions(matrices, tstride);
            bool have_pos0 = valid_xform && self.transform < matrices;
            float3 self_pos0 = have_pos0 ? origin(self.transform) : float3(0.0, 0.0, 0.0);
            uint self_te = eff_xform(self);
            bool have_pose = valid_xform && self_te < matrices;
            float3 self_pose = have_pose ? origin(self_te) : float3(0.0, 0.0, 0.0);
#endif

            // Precompute raw, sRGB and linear marker colors once per vertex.
            uint3 dancerColors = (own << 8) | 255u;
            uint3 helperColors = 0xff0000u | ((own & 255u) << 8) | (own >> 8);
            [loop] for (uint j = first; j <= end; j++) {
                Instance other = instances[j];
                uint orgb = other.color & 0xffffff;
                // White RGB is reserved for ordinary instances, at any fade level.
                [branch] if (orgb == 0xffffff) continue;
                if (j == id) continue;
                bool hit = valid_xform && orgb == 0x03fe01 &&
                    other.transform == self.transform && other.previous == self.previous;
                if (!hit && owner_valid && (any(orgb == dancerColors) || any(orgb == helperColors))) {
#ifdef HAS_XFORM
                    bool near0 = false;
                    bool neare = false;
                    bool checked = false;
                    if (have_pos0 && other.transform != 0 && other.transform < matrices) {
                        float3 diff0 = origin(other.transform) - self_pos0;
                        near0 = dot(diff0, diff0) < 128.0 * 128.0;
                        checked = true;
                    }
                    uint other_te = eff_xform(other);
                    if (have_pose && other.transform != 0 && other_te < matrices) {
                        float3 diffe = origin(other_te) - self_pose;
                        neare = dot(diffe, diffe) < 128.0 * 128.0;
                        checked = true;
                    }
                    hit = checked ? (near0 || neare) : true;
#else
                    hit = true;
#endif
                }
                if (hit) {
                    result = 1;
                    break;
                }
            }
        }
    }
    return result;
}
