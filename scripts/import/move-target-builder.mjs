import { localized } from "./builder-common.mjs";

export function buildActivityRange(
  range
) {
  const parsed =
    parseRange(
      range
    );

  return {
    value:
      parsed.value,

    units:
      parsed.units,

    special: "",
    override: true
  };
}

export function parseRange(
  range
) {
  if (!range) {
    return {
      value: null,
      units: "",
      isMelee: false,
      isSelf: false,
      raw: ""
    };
  }

  if (
    typeof range ===
    "object"
  ) {
    if (
      range.type ===
      "melee"
    ) {
      return {
        value: 5,
        units: "ft",
        isMelee: true,
        isSelf: false,
        raw:
          range.raw ??
          "melee"
      };
    }

    if (
      range.type ===
      "self"
    ) {
      return {
        value: null,
        units: "self",
        isMelee: false,
        isSelf: true,
        raw:
          range.raw ??
          "self"
      };
    }

    if (
      Number.isFinite(
        Number(
          range.value
        )
      )
    ) {
      return {
        value:
          Number(
            range.value
          ),

        units:
          range.unit ??
          "ft",

        isMelee: false,
        isSelf: false,

        raw:
          range.raw ??
          ""
      };
    }

    return parseRange(
      range.raw
    );
  }

  const text =
    String(range)
      .trim()
      .toLowerCase();

  if (
    text ===
    "melee"
  ) {
    return {
      value: 5,
      units: "ft",
      isMelee: true,
      isSelf: false,
      raw: text
    };
  }

  if (
    text.startsWith(
      "self"
    )
  ) {
    return {
      value: null,
      units: "self",
      isMelee: false,
      isSelf: true,
      raw: text
    };
  }

  const feet =
    text.match(
      /(\d+)\s*ft/
    );

  return {
    value:
      feet
        ? Number(
            feet[1]
          )
        : null,

    units:
      feet
        ? "ft"
        : "",

    isMelee: false,
    isSelf: false,
    raw: text
  };
}

function legacyMoveArea(
  move
) {

  const englishDescription =
    localized(
      move?.description,
      "en",
      ""
    );


  const radius =
    englishDescription.match(
      /\b(\d+)\s*(?:foot|feet|ft)\s+radius\b/i
    );


  if (!radius) {

    return null;
  }


  const centeredOnSelf =
    /\bcentered\s+on\s+(?:you|yourself)\b/i.test(
      englishDescription
    );


  const centeredOnPoint =
    /\bcentered\s+on\s+(?:a\s+)?point\b/i.test(
      englishDescription
    );


  let origin = null;
  if (centeredOnSelf) {origin = "self";} else if (centeredOnPoint) {origin = "point";}


  return {
    type:
      "radius",

    size:
      Number(
        radius[1]
      ),

    unit:
      "ft",

    origin
  };
}

function resolveMoveArea(
  move
) {

  const canonical =
    move?.area;


  if (
    canonical &&
    Number.isFinite(
      Number(
        canonical.size
      )
    )
  ) {

    return {
      type:
        String(
          canonical.type ??
          ""
        )
          .trim()
          .toLowerCase(),

      size:
        Number(
          canonical.size
        ),

      unit:
        String(
          canonical.unit ??
          "ft"
        )
          .trim()
          .toLowerCase(),

      origin:
        canonical.origin ??
        null
    };
  }


  /*
   * Compatibilidad temporal.
   *
   * Algunos Move Items existentes conservan
   * moveDefinition de schema 0.3.0 y aún no
   * poseen move.area.
   *
   * No contiene reglas específicas de Poison Gas.
   */

  return legacyMoveArea(
    move
  );
}

export function buildTarget(
  move
) {

  const parsedRange =
    parseRange(
      move.range
    );


  const canonicalArea =
    resolveMoveArea(
      move
    );


  /*
   * Contrato nuevo:
   *
   * Move normalizado
   *       ↓
   * move.area
   *       ↓
   * D&D5e Activity Template
   */

  if (
    canonicalArea?.type &&
    canonicalArea.size > 0
  ) {

    return {
      template: {
        count:
          "",

        contiguous:
          false,

        type:
          canonicalArea.type,

        size:
          String(
            canonicalArea.size
          ),

        width:
          canonicalArea.type ===
            "line"
            ? "5"
            : "",

        height:
          "",

        units:
          canonicalArea.unit ||
          "ft"
      },

      affects: {
        count:
          "",

        type:
          "",

        choice:
          false,

        special:
          ""
      },

      prompt:
        true,

      override:
        true
    };
  }


  /*
   * Compatibilidad con rangos que ya expresaban
   * directamente su propia área, por ejemplo:
   *
   * self (20ft radius)
   *
   * Esto se mantiene mientras completamos la
   * normalización de todas las áreas.
   */

  const raw =
    parsedRange.raw;


  const legacyRangeArea =
    raw.match(
      /(\d+)\s*ft\s*(radius|cone|line|cube|sphere)/i
    );


  if (
    legacyRangeArea
  ) {

    const type =
      legacyRangeArea[2]
        .toLowerCase();


    return {
      template: {
        count:
          "",

        contiguous:
          false,

        type,

        size:
          String(
            legacyRangeArea[1]
          ),

        width:
          type === "line"
            ? "5"
            : "",

        height:
          "",

        units:
          "ft"
      },

      affects: {
        count:
          "",

        type:
          "",

        choice:
          false,

        special:
          ""
      },

      prompt:
        true,

      override:
        true
    };
  }


  return {
    template: {
      count:
        "",

      contiguous:
        false,

      type:
        "",

      size:
        "",

      width:
        "",

      height:
        "",

      units:
        "ft"
    },

    affects: {
      count:
        "1",

      type:
        parsedRange.isSelf
          ? "self"
          : "creature",

      choice:
        false,

      special:
        ""
    },

    prompt:
      !parsedRange.isSelf,

    override:
      true
  };
}
