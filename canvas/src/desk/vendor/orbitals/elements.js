/*! orbitals 0.3.0 elements | MIT | Kevin Rajan. AODL encodings (kvnloo/aodl) pinned in src/aodl-data.js. */

// src/aodl-data.js
var freeze = (o) => {
  if (o && typeof o === "object" && !Object.isFrozen(o)) {
    Object.freeze(o);
    for (const v of Object.values(o)) freeze(v);
  }
  return o;
};
var AODL_SOURCE = freeze({
  "repo": "kvnloo/aodl",
  "commit": "636f3883add07aa450f1ce37c0c749caf1fc32d8",
  "visualEncodingVersion": "2026-09-10.0",
  "irMapEncodingVersion": "2026-09-10.1",
  "hotlSpecVersion": "0.2",
  "files": [
    "encodings/visual.json",
    "encodings/ir-map.json",
    "encodings/topology-graphs.json"
  ]
});
var AODL_VISUAL = freeze({
  "schemaVersion": 2,
  "encodingVersion": "2026-09-10.0",
  "semantics": {
    "provider": "base hue family",
    "model": "core geometry and secondary spectral shift",
    "effort": "orbit count and energy amplitude",
    "topology": "declared coordination silhouette; IR mapping is required and never inferred from the drawing",
    "operatingMode": "temporal organization rune",
    "state": "motion cadence and explicit text",
    "economics": "bounded value-score perimeter; dashed when unmeasured"
  },
  "providers": {
    "openai": {
      "label": "OpenAI",
      "hue": "#54d7c2"
    },
    "anthropic": {
      "label": "Anthropic",
      "hue": "#e6b86f"
    },
    "xai": {
      "label": "xAI",
      "hue": "#d875ef"
    },
    "moonshot": {
      "label": "Moonshot",
      "hue": "#7f91ff"
    },
    "cursor": {
      "label": "Cursor",
      "hue": "#5ea9ff"
    },
    "fable": {
      "label": "Fable",
      "hue": "#ef7d63"
    },
    "multi": {
      "label": "Multi-provider",
      "hue": "#d9bd7a"
    },
    "unknown": {
      "label": "Unspecified",
      "hue": "#9ca39a"
    }
  },
  "models": {
    "codex": {
      "label": "Codex",
      "core": "lattice",
      "accent": "#54d7c2"
    },
    "codex-sol": {
      "label": "Codex Sol",
      "core": "lattice",
      "accent": "#f2c75f"
    },
    "claude-haiku": {
      "label": "Claude Haiku",
      "core": "facet",
      "accent": "#e6b86f"
    },
    "grok": {
      "label": "Grok",
      "core": "flare",
      "accent": "#ef5b45"
    },
    "grok-lite": {
      "label": "Grok Lite",
      "core": "flare",
      "accent": "#d875ef"
    },
    "kimi": {
      "label": "Kimi",
      "core": "crescent",
      "accent": "#7f91ff"
    },
    "fable": {
      "label": "Fable",
      "core": "prism",
      "accent": "#c56fe8"
    },
    "cursor": {
      "label": "Cursor",
      "core": "bracket",
      "accent": "#5ea9ff"
    },
    "multi": {
      "label": "Mixed models",
      "core": "linked",
      "accent": "#d9bd7a"
    },
    "unknown": {
      "label": "Unspecified",
      "core": "plain",
      "accent": "#9ca39a"
    }
  },
  "efforts": {
    "min": {
      "label": "Min",
      "orbits": 1,
      "energy": 0.35,
      "accent": "#92a198"
    },
    "standard": {
      "label": "Standard",
      "orbits": 2,
      "energy": 0.55,
      "accent": "#7ee3a0"
    },
    "high": {
      "label": "High",
      "orbits": 3,
      "energy": 0.78,
      "accent": "#68dfff"
    },
    "max": {
      "label": "Max",
      "orbits": 4,
      "energy": 1,
      "accent": "#ffd34c"
    },
    "unknown": {
      "label": "Unspecified",
      "orbits": 1,
      "energy": 0.2,
      "accent": "#9ca39a"
    }
  },
  "topologies": {
    "solo": {
      "label": "Solo",
      "description": "One agent owns the bounded task.",
      "pattern": "solo",
      "satellites": 0,
      "power": 0.16,
      "nodeAccent": "#7ee3a0"
    },
    "paired": {
      "label": "Paired",
      "description": "Two agents work in direct partnership.",
      "pattern": "paired",
      "satellites": 1,
      "power": 0.38,
      "nodeAccent": "#68dfff"
    },
    "council": {
      "label": "Council",
      "description": "Specialists advise a central synthesis decision.",
      "pattern": "council",
      "satellites": 4,
      "power": 0.72,
      "nodeAccent": "#cf78ef"
    },
    "hierarchy": {
      "label": "Hierarchy",
      "description": "A manager delegates down a branching tree.",
      "pattern": "hierarchy",
      "satellites": 6,
      "power": 0.64,
      "nodeAccent": "#68dfff"
    },
    "mesh": {
      "label": "Mesh",
      "description": "Peers exchange work directly with one another.",
      "pattern": "mesh",
      "satellites": 6,
      "power": 0.82,
      "nodeAccent": "#ef8a43"
    },
    "ring": {
      "label": "Ring",
      "description": "Information circulates through a closed peer loop.",
      "pattern": "ring",
      "satellites": 7,
      "power": 0.58,
      "nodeAccent": "#ef5b45"
    },
    "star": {
      "label": "Star",
      "description": "A central hub distributes tasks to independent spokes.",
      "pattern": "star",
      "satellites": 6,
      "power": 0.62,
      "nodeAccent": "#68dfff"
    },
    "swarm": {
      "label": "Swarm",
      "description": "A decentralized group coordinates through local signals.",
      "pattern": "swarm",
      "satellites": 7,
      "power": 1,
      "nodeAccent": "#ff4b2f"
    },
    "cluster": {
      "label": "Cluster",
      "description": "Semi-independent agent groups coordinate at their edges.",
      "pattern": "cluster",
      "satellites": 7,
      "power": 0.76,
      "nodeAccent": "#68dfff"
    },
    "parallel": {
      "label": "Parallel",
      "description": "A task fans out across simultaneous independent lanes.",
      "pattern": "parallel",
      "satellites": 4,
      "power": 0.7,
      "nodeAccent": "#68dfff"
    },
    "pipeline": {
      "label": "Pipeline",
      "description": "Specialists hand work forward in a fixed sequence.",
      "pattern": "pipeline",
      "satellites": 4,
      "power": 0.55,
      "nodeAccent": "#cf78ef"
    },
    "supervisor": {
      "label": "Supervisor",
      "description": "A supervisor observes peers and intervenes on exceptions.",
      "pattern": "supervisor",
      "satellites": 5,
      "power": 0.74,
      "nodeAccent": "#ef5b45"
    },
    "blackboard": {
      "label": "Blackboard",
      "description": "Agents coordinate by reading and writing shared memory.",
      "pattern": "blackboard",
      "satellites": 6,
      "power": 0.7,
      "nodeAccent": "#7ee3a0"
    },
    "marketplace": {
      "label": "Marketplace",
      "description": "Agents claim or bid for work around a shared queue.",
      "pattern": "marketplace",
      "satellites": 6,
      "power": 0.72,
      "nodeAccent": "#ef8a43"
    },
    "hybrid": {
      "label": "Hybrid",
      "description": "Multiple coordination patterns coexist in one system.",
      "pattern": "hybrid",
      "satellites": 7,
      "power": 0.88,
      "nodeAccent": "#7f91ff"
    },
    "unknown": {
      "label": "Unspecified",
      "description": "Coordination topology has not been declared.",
      "pattern": "unknown",
      "satellites": 0,
      "power": 0,
      "nodeAccent": "#9ca39a"
    }
  },
  "operatingModes": {
    "copilot": {
      "label": "Copilot",
      "marker": "link",
      "accent": "#7ee3a0",
      "motion": "paired_sync",
      "description": "Live paired work"
    },
    "overnight": {
      "label": "Overnight",
      "marker": "crescent",
      "accent": "#7f91ff",
      "motion": "slow_nocturne",
      "description": "Autonomous long-running harness"
    },
    "continuous": {
      "label": "Continuous",
      "marker": "cycle",
      "accent": "#54d7c2",
      "motion": "closed_cycle",
      "description": "Closed steady improvement cycle"
    },
    "tournament": {
      "label": "Tournament",
      "marker": "fork",
      "accent": "#cf78ef",
      "motion": "fork_alternation",
      "description": "Forked competitive variants"
    },
    "batch": {
      "label": "Batch",
      "marker": "stack",
      "accent": "#d9bd7a",
      "motion": "finite_scan",
      "description": "Bounded queued run"
    },
    "unknown": {
      "label": "Unspecified",
      "marker": "unknown",
      "accent": "#9ca39a",
      "motion": "none",
      "description": "Mode not declared"
    }
  },
  "runtimeStates": {
    "claimed": {
      "label": "Claimed",
      "marker": "hollow",
      "accent": "#d9bd7a"
    },
    "running": {
      "label": "Running",
      "marker": "flow",
      "accent": "#7ee3a0"
    },
    "paused": {
      "label": "Paused",
      "marker": "pause",
      "accent": "#9ca39a"
    },
    "stale": {
      "label": "Stale evidence",
      "marker": "expired",
      "accent": "#777e78"
    },
    "blocked": {
      "label": "Blocked",
      "marker": "contain",
      "accent": "#e8513a"
    },
    "unknown": {
      "label": "Unspecified",
      "marker": "unknown",
      "accent": "#9ca39a"
    }
  },
  "economics": {
    "valueScore": {
      "label": "Value score",
      "unit": "points",
      "minimum": 0,
      "maximum": 100
    },
    "tokenCost": {
      "label": "Token cost",
      "unit": "tokens",
      "minimum": 0
    }
  },
  "ownerRules": [
    {
      "prefix": "codex-sol",
      "provider": "openai",
      "model": "codex-sol",
      "effort": "unknown"
    },
    {
      "prefix": "codex",
      "provider": "openai",
      "model": "codex",
      "effort": "unknown"
    },
    {
      "prefix": "haiku",
      "provider": "anthropic",
      "model": "claude-haiku",
      "effort": "unknown"
    },
    {
      "prefix": "grok-lite",
      "provider": "xai",
      "model": "grok-lite",
      "effort": "unknown"
    },
    {
      "prefix": "grok",
      "provider": "xai",
      "model": "grok",
      "effort": "unknown"
    },
    {
      "prefix": "kimi",
      "provider": "moonshot",
      "model": "kimi",
      "effort": "unknown"
    },
    {
      "prefix": "fable",
      "provider": "fable",
      "model": "fable",
      "effort": "unknown"
    },
    {
      "prefix": "cursor",
      "provider": "cursor",
      "model": "cursor",
      "effort": "unknown"
    }
  ],
  "ownedBy": "kvnloo/aodl"
});
var AODL_IR_MAP = freeze({
  "schemaVersion": 1,
  "hotlSpecVersion": "0.2",
  "encodingVersion": "2026-09-10.1",
  "rule": "tau is partial. A visual channel or silhouette compiles only through this map. Unknown ids and not-inferred statuses are bot (fail closed).",
  "channels": {
    "provider": {
      "layer": "visual",
      "visual": "outer hue family",
      "hotl": null,
      "object": null,
      "compile": "none",
      "job": "Hue is not a node kind. Executor identity may be a label on V_t; it does not compile from color."
    },
    "model": {
      "layer": "visual",
      "visual": "core geometry",
      "hotl": null,
      "object": null,
      "compile": "none",
      "job": "Geometry is not a node kind. Model identity may be a label on V_t; it does not compile from shape."
    },
    "effort": {
      "layer": "visual",
      "visual": "orbit count + energy amplitude",
      "hotl": "constraints.budgets (declared)",
      "object": "Gamma_t",
      "compile": "declared-only",
      "job": "Orbits are not spend evidence. Effort is declared budget, never a receipt."
    },
    "topology": {
      "layer": "visual+ir",
      "visual": "coordination silhouette",
      "hotl": "policies.kinds + declared edges",
      "object": "Pi_t + E_t",
      "compile": "ir-map",
      "job": "Shape is a declared coordination class. Compile only through topologies[id]. Density of a drawing is not connectivity."
    },
    "operatingMode": {
      "layer": "visual",
      "visual": "temporal organization rune",
      "hotl": null,
      "object": null,
      "compile": "none",
      "job": "Not in HOTL 0.2. Copilot/overnight/tournament are visual runes, not policies.kinds."
    },
    "state": {
      "layer": "visual",
      "visual": "runtime cadence + marker",
      "hotl": null,
      "object": "S_t (observed)",
      "compile": "none",
      "job": "Cadence is not intent. Observed O_t is a different object from the document."
    },
    "economics": {
      "layer": "visual",
      "visual": "value-score perimeter; dashed when unmeasured",
      "hotl": "constraints.budgets (declared)",
      "object": "Gamma_t",
      "compile": "declared-only",
      "job": "Dashed = unmeasured. Never evidence of spend. Payment execution stays unsupported."
    }
  },
  "fromHotl": {
    "sequence": "pipeline",
    "fanout": "parallel",
    "reducer": "cluster",
    "recursion": "hierarchy",
    "auction": "marketplace",
    "human_gate": "supervisor",
    "retry": null,
    "blackboard": "blackboard"
  },
  "topologies": {
    "solo": {
      "status": "expressible",
      "policies": {
        "kinds": [
          "sequence"
        ],
        "fanIn": "all"
      },
      "typicalNodes": [
        "executor"
      ],
      "typicalEdges": [],
      "example": null,
      "note": "One declared executor. No fan-out."
    },
    "paired": {
      "status": "expressible",
      "policies": {
        "kinds": [
          "sequence"
        ],
        "fanIn": "all"
      },
      "typicalNodes": [
        "executor",
        "verifier"
      ],
      "typicalEdges": [
        "dependency",
        "critique",
        "verification"
      ],
      "example": null,
      "note": "Two agents in direct partnership. Verification is an edge, not implied by the second dot."
    },
    "council": {
      "status": "expressible",
      "policies": {
        "kinds": [
          "fanout",
          "reducer"
        ],
        "fanIn": "quorum"
      },
      "typicalNodes": [
        "executor",
        "verifier"
      ],
      "typicalEdges": [
        "dependency",
        "critique"
      ],
      "example": null,
      "note": "Quorum fan-in must be declared. The ring is not consensus."
    },
    "hierarchy": {
      "status": "expressible",
      "policies": {
        "kinds": [
          "recursion"
        ],
        "fanIn": "all",
        "dynamic": {
          "allowed": true,
          "maxChildren": "finite",
          "maxDepth": "finite"
        }
      },
      "typicalEdges": [
        "delegation"
      ],
      "example": "examples/valid/bounded-recursion.json",
      "note": "Delegation depth is finite. Unbounded spawn fails closed."
    },
    "mesh": {
      "status": "expressible",
      "policies": {
        "kinds": [
          "fanout"
        ],
        "fanIn": "all"
      },
      "typicalEdges": [
        "message",
        "data"
      ],
      "example": null,
      "note": "Every peer edge must be declared. There is no HOTL kind named mesh."
    },
    "ring": {
      "status": "expressible",
      "policies": {
        "kinds": [
          "sequence"
        ],
        "fanIn": "all"
      },
      "typicalEdges": [
        "message"
      ],
      "forbidden": [
        "dependency cycle"
      ],
      "example": null,
      "note": "Ring is a directed message circuit. Dependency cycles fail closed."
    },
    "star": {
      "status": "expressible",
      "policies": {
        "kinds": [
          "fanout"
        ],
        "fanIn": "all"
      },
      "typicalEdges": [
        "allocation",
        "delegation"
      ],
      "example": null,
      "note": "Hub-and-spoke is declared allocation/delegation, not implied centrality."
    },
    "swarm": {
      "status": "not-inferred",
      "requires": [
        "policies.dynamic.allowed",
        "finite maxChildren",
        "finite maxDepth",
        "reserved budget"
      ],
      "doesNotImply": [
        "consensus",
        "intelligence",
        "mesh",
        "marketplace"
      ],
      "typicalEdges": [
        "message"
      ],
      "example": null,
      "note": "Swarm is a visual silhouette. IR is bounded dynamic spawn, not a node kind."
    },
    "cluster": {
      "status": "expressible",
      "policies": {
        "kinds": [
          "fanout",
          "reducer"
        ],
        "fanIn": "reducer"
      },
      "typicalEdges": [
        "dependency",
        "message"
      ],
      "example": "examples/valid/fanout-fanin.json",
      "note": "Subgraphs coordinate only at declared edges."
    },
    "parallel": {
      "status": "expressible",
      "policies": {
        "kinds": [
          "fanout"
        ],
        "fanIn": "all"
      },
      "typicalEdges": [
        "dependency"
      ],
      "example": "examples/valid/fanout-fanin.json"
    },
    "pipeline": {
      "status": "expressible",
      "policies": {
        "kinds": [
          "sequence",
          "retry"
        ],
        "fanIn": "all"
      },
      "typicalEdges": [
        "dependency",
        "verification"
      ],
      "example": "examples/valid/pipeline.json"
    },
    "supervisor": {
      "status": "expressible",
      "policies": {
        "kinds": [
          "human_gate"
        ],
        "fanIn": "all"
      },
      "typicalNodes": [
        "verifier",
        "humanGate"
      ],
      "typicalEdges": [
        "control",
        "observation"
      ],
      "example": null,
      "note": "Supervisor is control/observation + an explicit humanGate, not a health color."
    },
    "blackboard": {
      "status": "expressible",
      "policies": {
        "kinds": [
          "sequence"
        ],
        "fanIn": "all"
      },
      "typicalNodes": [
        "memory",
        "stateStore"
      ],
      "typicalEdges": [
        "data"
      ],
      "example": null,
      "note": "Shared memory is a node kind (memory/stateStore), not a topology kind."
    },
    "marketplace": {
      "status": "expressible",
      "policies": {
        "kinds": [
          "auction"
        ],
        "fanIn": "any",
        "auction": {
          "phases": [
            "announce",
            "bid",
            "award",
            "execute",
            "verify",
            "settle"
          ],
          "payment": "unsupported"
        }
      },
      "typicalEdges": [
        "allocation",
        "verification",
        "control"
      ],
      "example": "examples/valid/market.json",
      "note": "Marketplace is allocation policy \u03A0_t, not a product. Payment execution is unsupported."
    },
    "hybrid": {
      "status": "not-inferred",
      "requires": [
        "explicit policies.kinds listing every active pattern"
      ],
      "doesNotImply": [
        "union of all silhouettes",
        "craid",
        "swarm"
      ],
      "example": "examples/valid/craid.json",
      "note": "Unlabeled hybrid is invalid. The named program is C(RAID): Continuous Research, Analysis, Integration, Deployment. kinds must list sequence, fanout, reducer, human_gate. D to R is observation, never dependency. See spec/craid.md."
    },
    "unknown": {
      "status": "unspecified",
      "example": null,
      "note": "Topology unreported. Decoder stays dashed; validator does not invent a class."
    }
  },
  "translation": {
    "symbol": "tau",
    "partial": true,
    "failClosed": "bot",
    "latex": "\\tau : \\mathsf{Visual} \\rightharpoonup \\mathsf{HOTL}_{0.2} \\cup \\{\\bot\\}",
    "inverseLatex": "\\tau^{-1} : \\Pi_t.\\mathsf{kinds} \\rightharpoonup \\mathsf{silhouette} \\cup \\{\\bot\\}",
    "domain": "visual channels + topology silhouettes",
    "codomain": "HOTL 0.2 (V_t, E_t, S_t, Pi_t, Gamma_t)",
    "threeObjects": [
      "intent",
      "plan",
      "observed"
    ],
    "note": "Cores decode declared metadata. They are not O_t. Solarpunk/HomeForge consumes visual.json; it does not own ids."
  }
});
var AODL_GRAPHS = freeze({
  "solo": {
    "nodes": [
      [
        36,
        22,
        7
      ]
    ],
    "edges": []
  },
  "paired": {
    "nodes": [
      [
        21,
        22,
        4.8
      ],
      [
        51,
        22,
        4.8
      ]
    ],
    "edges": [
      [
        0,
        1
      ]
    ]
  },
  "council": {
    "nodes": [
      [
        36,
        22,
        6
      ],
      [
        36,
        6,
        3.3
      ],
      [
        53,
        22,
        3.3
      ],
      [
        36,
        38,
        3.3
      ],
      [
        19,
        22,
        3.3
      ]
    ],
    "edges": [
      [
        0,
        1
      ],
      [
        0,
        2
      ],
      [
        0,
        3
      ],
      [
        0,
        4
      ],
      [
        1,
        2
      ],
      [
        2,
        3
      ],
      [
        3,
        4
      ],
      [
        4,
        1
      ]
    ],
    "envelope": "council"
  },
  "hierarchy": {
    "nodes": [
      [
        36,
        5,
        3.8
      ],
      [
        23,
        19,
        3.3
      ],
      [
        49,
        19,
        3.3
      ],
      [
        14,
        36,
        3
      ],
      [
        29,
        36,
        3
      ],
      [
        43,
        36,
        3
      ],
      [
        58,
        36,
        3
      ]
    ],
    "edges": [
      [
        0,
        1
      ],
      [
        0,
        2
      ],
      [
        1,
        3
      ],
      [
        1,
        4
      ],
      [
        2,
        5
      ],
      [
        2,
        6
      ]
    ]
  },
  "mesh": {
    "nodes": [
      [
        36,
        5,
        3.2
      ],
      [
        54,
        13,
        3.2
      ],
      [
        54,
        32,
        3.2
      ],
      [
        36,
        39,
        3.2
      ],
      [
        18,
        32,
        3.2
      ],
      [
        18,
        13,
        3.2
      ]
    ],
    "edges": [
      [
        0,
        1
      ],
      [
        1,
        2
      ],
      [
        2,
        3
      ],
      [
        3,
        4
      ],
      [
        4,
        5
      ],
      [
        5,
        0
      ],
      [
        0,
        2
      ],
      [
        0,
        3
      ],
      [
        1,
        3
      ],
      [
        1,
        4
      ],
      [
        2,
        4
      ],
      [
        2,
        5
      ],
      [
        3,
        5
      ]
    ]
  },
  "ring": {
    "nodes": [
      [
        36,
        5,
        3.2
      ],
      [
        51,
        11,
        3.2
      ],
      [
        57,
        26,
        3.2
      ],
      [
        46,
        38,
        3.2
      ],
      [
        26,
        38,
        3.2
      ],
      [
        15,
        26,
        3.2
      ],
      [
        21,
        11,
        3.2
      ]
    ],
    "edges": [
      [
        0,
        1
      ],
      [
        1,
        2
      ],
      [
        2,
        3
      ],
      [
        3,
        4
      ],
      [
        4,
        5
      ],
      [
        5,
        6
      ],
      [
        6,
        0
      ]
    ],
    "directed": true
  },
  "star": {
    "nodes": [
      [
        36,
        22,
        5.5
      ],
      [
        36,
        5,
        3
      ],
      [
        54,
        12,
        3
      ],
      [
        56,
        31,
        3
      ],
      [
        36,
        39,
        3
      ],
      [
        16,
        31,
        3
      ],
      [
        18,
        12,
        3
      ]
    ],
    "edges": [
      [
        0,
        1
      ],
      [
        0,
        2
      ],
      [
        0,
        3
      ],
      [
        0,
        4
      ],
      [
        0,
        5
      ],
      [
        0,
        6
      ]
    ]
  },
  "swarm": {
    "nodes": [
      [
        10,
        15,
        3
      ],
      [
        24,
        7,
        3
      ],
      [
        40,
        11,
        3
      ],
      [
        59,
        7,
        3
      ],
      [
        64,
        24,
        3
      ],
      [
        49,
        36,
        3
      ],
      [
        30,
        31,
        3
      ],
      [
        13,
        38,
        3
      ]
    ],
    "edges": [
      [
        0,
        1
      ],
      [
        0,
        6
      ],
      [
        1,
        2
      ],
      [
        1,
        6
      ],
      [
        2,
        3
      ],
      [
        2,
        4
      ],
      [
        2,
        6
      ],
      [
        3,
        4
      ],
      [
        4,
        5
      ],
      [
        5,
        6
      ],
      [
        6,
        7
      ],
      [
        7,
        0
      ]
    ],
    "soft": true
  },
  "cluster": {
    "nodes": [
      [
        16,
        10,
        2.8
      ],
      [
        9,
        21,
        2.8
      ],
      [
        23,
        21,
        2.8
      ],
      [
        50,
        9,
        2.8
      ],
      [
        43,
        20,
        2.8
      ],
      [
        57,
        20,
        2.8
      ],
      [
        34,
        29,
        2.8
      ],
      [
        27,
        39,
        2.8
      ],
      [
        41,
        39,
        2.8
      ]
    ],
    "edges": [
      [
        0,
        1
      ],
      [
        1,
        2
      ],
      [
        2,
        0
      ],
      [
        3,
        4
      ],
      [
        4,
        5
      ],
      [
        5,
        3
      ],
      [
        6,
        7
      ],
      [
        7,
        8
      ],
      [
        8,
        6
      ],
      [
        2,
        6
      ],
      [
        4,
        6
      ]
    ],
    "envelope": "cluster"
  },
  "parallel": {
    "nodes": [
      [
        12,
        22,
        4
      ],
      [
        52,
        7,
        3.2
      ],
      [
        60,
        22,
        3.2
      ],
      [
        52,
        37,
        3.2
      ]
    ],
    "edges": [
      [
        0,
        1
      ],
      [
        0,
        2
      ],
      [
        0,
        3
      ]
    ],
    "directed": true
  },
  "pipeline": {
    "nodes": [
      [
        9,
        22,
        3.5
      ],
      [
        22,
        22,
        3.5
      ],
      [
        36,
        22,
        3.5
      ],
      [
        50,
        22,
        3.5
      ],
      [
        63,
        22,
        3.5
      ]
    ],
    "edges": [
      [
        0,
        1
      ],
      [
        1,
        2
      ],
      [
        2,
        3
      ],
      [
        3,
        4
      ]
    ],
    "directed": true
  },
  "supervisor": {
    "nodes": [
      [
        36,
        22,
        6
      ],
      [
        36,
        5,
        3.2
      ],
      [
        53,
        16,
        3.2
      ],
      [
        47,
        36,
        3.2
      ],
      [
        25,
        36,
        3.2
      ],
      [
        19,
        16,
        3.2
      ]
    ],
    "edges": [
      [
        0,
        1
      ],
      [
        0,
        2
      ],
      [
        0,
        3
      ],
      [
        0,
        4
      ],
      [
        0,
        5
      ],
      [
        1,
        2
      ],
      [
        2,
        3
      ],
      [
        3,
        4
      ],
      [
        4,
        5
      ],
      [
        5,
        1
      ]
    ],
    "envelope": "supervisor"
  },
  "blackboard": {
    "nodes": [
      [
        36,
        5,
        3
      ],
      [
        55,
        12,
        3
      ],
      [
        57,
        33,
        3
      ],
      [
        36,
        39,
        3
      ],
      [
        15,
        33,
        3
      ],
      [
        17,
        12,
        3
      ]
    ],
    "edges": [
      [
        0,
        6
      ],
      [
        1,
        6
      ],
      [
        2,
        6
      ],
      [
        3,
        6
      ],
      [
        4,
        6
      ],
      [
        5,
        6
      ]
    ],
    "center": "blackboard"
  },
  "marketplace": {
    "nodes": [
      [
        36,
        5,
        3
      ],
      [
        55,
        12,
        3
      ],
      [
        57,
        33,
        3
      ],
      [
        36,
        39,
        3
      ],
      [
        15,
        33,
        3
      ],
      [
        17,
        12,
        3
      ]
    ],
    "edges": [
      [
        0,
        6
      ],
      [
        1,
        6
      ],
      [
        2,
        6
      ],
      [
        3,
        6
      ],
      [
        4,
        6
      ],
      [
        5,
        6
      ]
    ],
    "center": "marketplace",
    "envelope": "marketplace"
  },
  "hybrid": {
    "nodes": [
      [
        11,
        12,
        3.2
      ],
      [
        21,
        6,
        3
      ],
      [
        21,
        19,
        3
      ],
      [
        34,
        22,
        3.4
      ],
      [
        49,
        8,
        3
      ],
      [
        60,
        22,
        3
      ],
      [
        49,
        36,
        3
      ]
    ],
    "edges": [
      [
        0,
        1
      ],
      [
        0,
        2
      ],
      [
        1,
        2
      ],
      [
        2,
        3
      ],
      [
        3,
        4
      ],
      [
        4,
        5
      ],
      [
        5,
        6
      ],
      [
        6,
        4
      ],
      [
        3,
        6
      ]
    ],
    "soft": true
  },
  "unknown": {
    "nodes": [],
    "edges": [],
    "center": "unknown"
  }
});

// src/elements.js
var freeze2 = (o) => {
  if (o && typeof o === "object" && !Object.isFrozen(o)) {
    Object.freeze(o);
    for (const v of Object.values(o)) freeze2(v);
  }
  return o;
};
var ELEMENT_FAMILIES = freeze2([
  { id: "chain", label: "Linear & Bounded", blurb: "One owner or a fixed order of hand-offs.", ids: ["solo", "paired", "pipeline", "ring"] },
  { id: "radial", label: "Fan-out & Hub", blurb: "One source spreads work out and gathers it back.", ids: ["parallel", "star", "hierarchy", "council"] },
  { id: "field", label: "Shared State & Governance", blurb: "Coordination through a shared surface or a rule-keeper.", ids: ["supervisor", "blackboard", "marketplace", "cluster"] },
  { id: "swarm", label: "Peer & Emergent", blurb: "Peers, local signals and declared compositions.", ids: ["mesh", "swarm", "hybrid", "craid"] }
]);
var TABLE = {
  unknown: { z: 0, symbol: "??", family: "unknown", roles: [] },
  solo: { z: 1, symbol: "So", roles: ["agent"] },
  paired: { z: 2, symbol: "Pr", roles: ["maker", "checker"] },
  pipeline: { z: 3, symbol: "Pi", roles: ["intake", "plan", "build", "verify", "ship"] },
  ring: { z: 4, symbol: "Rg", roles: ["A", "B", "C", "D", "E", "F", "G"] },
  parallel: { z: 5, symbol: "Pa", roles: ["source", "lane A", "lane B", "lane C"], hub: 0 },
  star: { z: 6, symbol: "St", roles: ["hub", "spoke 1", "spoke 2", "spoke 3", "spoke 4", "spoke 5", "spoke 6"], hub: 0 },
  hierarchy: { z: 7, symbol: "Hi", roles: ["manager", "lead A", "lead B", "w1", "w2", "w3", "w4"], hub: 0, directed: true },
  council: { z: 8, symbol: "Cn", roles: ["chair", "critic", "scout", "analyst", "verifier"], hub: 0 },
  supervisor: { z: 9, symbol: "Sv", roles: ["supervisor", "peer 1", "peer 2", "peer 3", "peer 4", "peer 5"], hub: 0, kinds: ["humanGate"] },
  blackboard: { z: 10, symbol: "Bb", roles: ["agent 1", "agent 2", "agent 3", "agent 4", "agent 5", "agent 6", "board"], hub: 6 },
  marketplace: { z: 11, symbol: "Mk", roles: ["bidder 1", "bidder 2", "bidder 3", "bidder 4", "bidder 5", "bidder 6", "auction"], hub: 6 },
  cluster: { z: 12, symbol: "Cl", roles: ["a1", "a2", "a3", "b1", "b2", "b3", "reducer", "c2", "c3"], hub: 6 },
  mesh: { z: 13, symbol: "Ms", roles: ["peer A", "peer B", "peer C", "peer D", "peer E", "peer F"] },
  swarm: { z: 14, symbol: "Sw", roles: [] },
  hybrid: { z: 15, symbol: "Hy", roles: [] },
  craid: { z: 16, symbol: "Cr", roles: ["product", "research", "scout A", "scout B", "analysis", "critic", "integrate", "memory", "deploy", "captain"], hub: 1, directed: true }
};
var FAMILY_OF = Object.fromEntries(ELEMENT_FAMILIES.flatMap((f) => f.ids.map((id) => [id, f.id])));
var CRAID_KINDS = freeze2(["sequence", "retry", "fanout", "reducer", "human_gate"]);
var CRAID = {
  label: "C(RAID)",
  description: "Research, Analysis, Integration, Deployment, observed back into research.",
  status: "expressible",
  hotl: {
    status: "expressible",
    policies: { kinds: [...CRAID_KINDS], fanIn: "reducer" },
    typicalNodes: ["task", "executor", "verifier", "memory", "humanGate"],
    typicalEdges: ["dependency", "verification", "data", "control", "observation"],
    forbidden: ["dependency from D back to R (feedback cycle)"],
    requires: ["policies.kinds lists sequence, retry, fanout, reducer, human_gate", "an explicit humanGate on D", "D to R declared as observation"],
    doesNotImply: ["swarm", "an unlabeled hybrid"],
    example: "examples/valid/craid.json",
    note: "Named hybrid program, not a silhouette. D to R is observation, never dependency. Missing humanGate makes it a pipeline. See spec/craid.md."
  },
  // Bespoke 160x108 stage: R, A, I, D left to right, scouts fanned out of R, memory under I, and the dashed
  // observation arc from the captain gate back to research along the floor.
  graph: {
    nodes: [[10, 48, 4.4], [30, 48, 7.4], [50, 30, 5], [50, 66, 5], [72, 48, 7.4], [90, 31, 5], [108, 48, 7.4], [108, 76, 5.4], [130, 48, 7.4], [150, 48, 5.6]],
    edges: [[0, 1], [1, 2], [1, 3], [2, 4], [3, 4], [4, 5], [5, 6], [6, 7], [6, 8], [8, 9], [9, 1]],
    relations: ["dependency", "dependency", "dependency", "dependency", "dependency", "verification", "dependency", "data", "dependency", "control", "observation"],
    kinds: ["task", "task", "executor", "executor", "task", "verifier", "task", "memory", "task", "humanGate"],
    phases: [{ key: "R", label: "Research", node: 1 }, { key: "A", label: "Analysis", node: 4 }, { key: "I", label: "Integrate", node: 6 }, { key: "D", label: "Deploy", node: 8 }],
    directed: true,
    native: true
  },
  accent: "#d9bd7a",
  satellites: 9,
  power: 0.9
};
var GX = 2.2;
var OX = (160 - 72 * GX) / 2;
var OY = (108 - 44 * GX) / 2;
var RX = 1.95;
function stageGraph(id, g, extra) {
  const nodes = g.nodes.map(([x, y, r]) => [+(OX + x * GX).toFixed(2), +(OY + y * GX).toFixed(2), +(r * RX).toFixed(2)]);
  if (g.center && g.center !== "unknown") nodes.push([80, 54, g.center === "blackboard" ? 9.5 : 8.6]);
  const kinds = nodes.map((_, i) => g.center && i === nodes.length - 1 ? g.center === "blackboard" ? "memory" : "auction" : "executor");
  if (extra.kinds) extra.kinds.forEach((k, i) => {
    kinds[i] = k;
  });
  return {
    nodes,
    edges: g.edges.map((e) => [...e]),
    kinds,
    directed: Boolean(g.directed || extra.directed),
    envelope: g.envelope ?? null,
    center: g.center ?? null,
    soft: Boolean(g.soft)
  };
}
function build() {
  const out = {};
  const order = ["unknown", ...ELEMENT_FAMILIES.flatMap((f) => f.ids)];
  for (const id of order) {
    const row = TABLE[id];
    const isCraid = id === "craid";
    const vis = isCraid ? CRAID : AODL_VISUAL.topologies[id];
    const ir = isCraid ? CRAID.hotl : AODL_IR_MAP.topologies[id];
    const graph = isCraid ? CRAID.graph : stageGraph(id, AODL_GRAPHS[id], row);
    const status = ir.status;
    const tier = isCraid ? "named-hybrid" : status;
    const policies = ir.policies ?? null;
    out[id] = {
      id,
      z: row.z,
      number: String(row.z).padStart(2, "0"),
      symbol: row.symbol,
      label: vis.label,
      name: vis.label,
      description: vis.description,
      family: row.family ?? FAMILY_OF[id],
      status,
      tier,
      named: isCraid,
      parent: isCraid ? "hybrid" : null,
      notInferred: status === "not-inferred",
      expressible: status === "expressible",
      accent: isCraid ? CRAID.accent : vis.nodeAccent,
      satellites: isCraid ? CRAID.satellites : vis.satellites,
      power: isCraid ? CRAID.power : vis.power,
      roles: row.roles,
      hub: row.hub ?? null,
      hotl: {
        status,
        kinds: policies?.kinds ?? [],
        fanIn: policies?.fanIn ?? null,
        dynamic: policies?.dynamic ?? null,
        auction: policies?.auction ?? null,
        typicalNodes: ir.typicalNodes ?? [],
        typicalEdges: ir.typicalEdges ?? [],
        forbidden: ir.forbidden ?? [],
        requires: ir.requires ?? [],
        doesNotImply: ir.doesNotImply ?? [],
        example: ir.example ?? null,
        note: ir.note ?? null
      },
      payment: policies?.auction?.payment ?? null,
      graph: { ...graph, nodes: graph.nodes.map((n3) => [...n3]), edges: graph.edges.map((e) => [...e]) },
      decoder: status === "expressible" ? "solid" : "dashed"
    };
  }
  return freeze2(out);
}
var ELEMENTS = build();
var ELEMENT_IDS = Object.freeze(Object.keys(ELEMENTS));
var ELEMENT_STATES = Object.freeze(["running", "claimed", "paused", "stale", "blocked"]);
var STATE_SET = /* @__PURE__ */ new Set([...ELEMENT_STATES, "unknown"]);
var EFFORTS = Object.keys(AODL_VISUAL.efforts);
var PROVIDERS = Object.keys(AODL_VISUAL.providers);
var elementMeta = (id) => ELEMENTS[id] ?? ELEMENTS.unknown;
function normalizeElement(input) {
  const spec = typeof input === "string" ? { id: input } : input && typeof input === "object" ? input : {};
  const meta = elementMeta(spec.id ?? spec.topology);
  const state = meta.id === "unknown" ? "unknown" : spec.state == null ? "running" : STATE_SET.has(spec.state) ? spec.state : "unknown";
  const provider = spec.provider == null ? "multi" : PROVIDERS.includes(spec.provider) ? spec.provider : "unknown";
  const effort = spec.effort == null ? "standard" : EFFORTS.includes(spec.effort) ? spec.effort : "unknown";
  const count = meta.graph.nodes.length;
  const nodes = [];
  for (let i = 0; i < count; i++) {
    const given = Array.isArray(spec.nodes) ? spec.nodes[i] : null;
    const g = typeof given === "string" ? { label: given } : given ?? {};
    const p = g.provider != null && PROVIDERS.includes(g.provider) ? g.provider : null;
    nodes.push({ label: String(g.label ?? meta.roles[i] ?? ""), provider: p, kind: meta.graph.kinds?.[i] ?? "executor" });
  }
  const ints = (a, max) => Array.isArray(a) ? [...new Set(a.map(Number).filter((i) => Number.isInteger(i) && i >= 0 && i < max))].sort((x, y) => x - y) : [];
  return {
    id: meta.id,
    meta,
    state,
    provider,
    effort,
    nodes,
    activeNodes: ints(spec.activeNodes, count),
    activeEdges: ints(spec.activeEdges, meta.graph.edges.length),
    label: spec.label != null ? String(spec.label) : meta.label,
    orb: typeof spec.orb === "string" ? spec.orb : null,
    source: spec.source ?? null
  };
}
var has = (list, k) => Array.isArray(list) && list.includes(k);
var finite = (v) => typeof v === "number" && Number.isFinite(v) && v >= 0;
function ownerOf(label2) {
  const s = String(label2 ?? "").toLowerCase();
  for (const r of AODL_VISUAL.ownerRules) if (s.startsWith(r.prefix)) return { provider: r.provider, model: r.model };
  return null;
}
var sameKinds = (kinds, want) => kinds.length === want.length && want.every((k) => kinds.includes(k));
function elementFromAodl(doc) {
  const fail = (reason) => ({ ...base, id: "unknown", status: "unspecified", notInferred: false, reason });
  const ok = (id, reason, extra = {}) => ({ ...base, id, status: elementMeta(id).status, notInferred: elementMeta(id).notInferred, reason, ...extra });
  const graph = doc && typeof doc === "object" ? doc.intentGraph : null;
  const rawNodes = Array.isArray(graph?.nodes) ? graph.nodes : [];
  const rawEdges = Array.isArray(graph?.edges) ? graph.edges : [];
  const policies = doc?.policies && typeof doc.policies === "object" ? doc.policies : {};
  const kinds = Array.isArray(policies.kinds) ? policies.kinds.filter((k) => typeof k === "string") : [];
  const nodes = rawNodes.map((nd) => {
    const label2 = String(nd?.label ?? nd?.id ?? "");
    const owner = ownerOf(nd?.harness) ?? ownerOf(nd?.owner) ?? ownerOf(nd?.id) ?? ownerOf(nd?.label);
    return { id: String(nd?.id ?? ""), label: label2, kind: String(nd?.kind ?? "unknown"), provider: owner?.provider ?? null };
  });
  const edges = rawEdges.map((e) => ({ from: String(e?.from ?? ""), to: String(e?.to ?? ""), relation: String(e?.relation ?? e?.kind ?? "unknown") }));
  const provs = [...new Set(nodes.map((nd) => nd.provider).filter(Boolean))];
  const relations = {};
  for (const e of edges) relations[e.relation] = (relations[e.relation] ?? 0) + 1;
  const base = {
    nodes,
    edges,
    kinds,
    fanIn: typeof policies.fanIn === "string" ? policies.fanIn : null,
    provider: provs.length === 1 ? provs[0] : provs.length > 1 ? "multi" : "unknown",
    counts: { nodes: nodes.length, edges: edges.length, relations },
    graphId: typeof doc?.graphId === "string" ? doc.graphId : null,
    specVersion: typeof doc?.specVersion === "string" ? doc.specVersion : null
  };
  if (!doc || typeof doc !== "object") return fail("not a HOTL document");
  if (base.specVersion !== AODL_IR_MAP.hotlSpecVersion) return fail(`specVersion ${base.specVersion ?? "missing"} is not HOTL ${AODL_IR_MAP.hotlSpecVersion}`);
  if (dependencyCycle(edges)) return fail("dependency cycle (HOTL fails closed)");
  const dyn = policies.dynamic ?? {};
  const bounded = dyn.allowed === true && finite(dyn.maxChildren) && finite(dyn.maxDepth);
  const reserved = finite(doc.constraints?.budgets?.tokens) && doc.constraints.budgets.tokens > 0;
  const declared = typeof doc.topology === "string" ? doc.topology : null;
  if (declared) {
    if (declared === "craid") {
      if (CRAID_KINDS.every((k) => has(kinds, k)) && edges.some((e) => e.relation === "observation")) return ok("craid", "declared craid with its kinds and the observation loop");
      return fail("craid declared without every CRAID kind and an observation edge");
    }
    const ir = AODL_IR_MAP.topologies[declared];
    if (!ir) return fail(`topology ${declared} is not an AODL id`);
    if (declared === "swarm") {
      if (bounded && reserved) return ok("swarm", "declared swarm with bounded dynamic spawn and a reserved budget (still not inferred)");
      return fail("swarm declared without finite maxChildren, maxDepth and a reserved budget");
    }
    if (declared === "hybrid") {
      if (kinds.length >= 2) return ok("hybrid", "declared hybrid with explicit policies.kinds (still not inferred)");
      return fail("hybrid declared without explicit policies.kinds");
    }
    if (ir.status === "expressible") {
      const need = ir.policies?.kinds ?? [];
      if (need.every((k) => has(kinds, k))) return ok(declared, `declared ${declared}; policies.kinds carries ${need.join(", ")}`);
      return fail(`declared ${declared} but policies.kinds lacks ${need.filter((k) => !has(kinds, k)).join(", ")}`);
    }
    return fail(`topology ${declared} is ${ir.status}`);
  }
  if (CRAID_KINDS.every((k) => has(kinds, k))) {
    if (!edges.some((e) => e.relation === "observation")) return fail("every CRAID kind but no observation loop: an unlabeled hybrid is not inferred");
    if (!nodes.some((nd) => nd.kind === "humanGate")) return fail("CRAID kinds without a humanGate on D");
    return ok("craid", "policies.kinds lists every CRAID kind and D to R is observation");
  }
  if (!kinds.length) return fail("no policies.kinds declared");
  const exact = Object.entries(AODL_IR_MAP.topologies).filter(([, ir]) => ir.status === "expressible" && ir.policies && sameKinds(kinds, ir.policies.kinds) && ir.policies.fanIn === base.fanIn);
  const lead = LEAD.find((k) => has(kinds, k));
  const viaTable = lead ? AODL_IR_MAP.fromHotl[lead] : null;
  if (exact.length === 1) return guard(exact[0][0], `policies match ${exact[0][0]} (${kinds.join(", ")}; fanIn ${base.fanIn})`);
  if (exact.length > 1 && viaTable && exact.some(([id]) => id === viaTable)) return guard(viaTable, `policies match ${viaTable} via fromHotl.${lead}`);
  if (!viaTable) return fail(lead ? `fromHotl.${lead} has no silhouette` : `no kind in fromHotl (${kinds.join(", ")})`);
  return guard(viaTable, `fromHotl.${lead} -> ${viaTable}`);
  function guard(id, reason) {
    const el = elementMeta(id);
    if (el.status !== "expressible") return fail(`${id} is ${el.status}`);
    if (id === "hierarchy" && !(dyn.allowed === true ? bounded : true)) return fail("recursion without finite maxChildren / maxDepth (unbounded spawn)");
    if (id === "supervisor" && !nodes.some((nd) => nd.kind === "humanGate")) return fail("human_gate without an explicit humanGate node");
    if (id === "marketplace" && policies.auction?.payment && policies.auction.payment !== "unsupported") return fail("auction payment execution is unsupported");
    return ok(id, reason);
  }
}
function dependencyCycle(edges) {
  const next = /* @__PURE__ */ new Map();
  for (const e of edges) if (e.relation === "dependency") next.set(e.from, [...next.get(e.from) ?? [], e.to]);
  const mark = /* @__PURE__ */ new Map();
  const visit = (v) => {
    if (mark.get(v) === 1) return true;
    if (mark.get(v) === 2) return false;
    mark.set(v, 1);
    for (const w of next.get(v) ?? []) if (visit(w)) return true;
    mark.set(v, 2);
    return false;
  };
  return [...next.keys()].some(visit);
}
var LEAD = ["auction", "recursion", "blackboard", "reducer", "fanout", "human_gate", "sequence", "retry"];
function elementSpecFromAodl(doc, extra = {}) {
  const m = elementFromAodl(doc);
  const meta = elementMeta(m.id);
  const labels = m.nodes.slice(0, meta.graph.nodes.length).map((nd) => ({ label: nd.label, provider: nd.provider }));
  return { id: m.id, provider: m.provider === "unknown" ? "multi" : m.provider, nodes: labels.length ? labels : void 0, source: m, ...extra };
}

// src/math.js
var TAU = Math.PI * 2;
var clamp01 = (x) => x < 0 ? 0 : x > 1 ? 1 : x;
var eo = (x) => {
  x = clamp01(x);
  return x >= 1 ? 1 : 1 - Math.pow(2, -10 * x);
};
var io = (x) => {
  x = clamp01(x);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
};
var springK = (x, decay = 6.5, freq = 9) => {
  x = clamp01(x);
  return x >= 1 ? 1 : 1 - Math.exp(-decay * x) * Math.cos(freq * x) * Math.pow(1 - x, 0.3);
};
var hash = (i) => {
  const s = Math.sin(i * 12.9898 + 78.233) * 43758.5453;
  return s - Math.floor(s);
};
var n = (v) => {
  const s = (Math.round(v * 10) / 10).toFixed(1);
  return s === "-0.0" ? "0.0" : s;
};
var n2 = (v) => (Math.round(v * 100) / 100).toFixed(2);
var ESC = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
var esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ESC[c]);
function mix(a, b, k) {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const ch = (sh) => Math.round((pa >> sh & 255) * (1 - k) + (pb >> sh & 255) * k);
  return "#" + [16, 8, 0].map((sh) => ch(sh).toString(16).padStart(2, "0")).join("");
}

// src/themes.js
var MOTION = { split: 1.2, decay: 6.5, freq: 9, trail: 6, trailDt: 0.06, pulse: 6, ease: 0.44 };
var talk = {
  name: "talk",
  label: "Talk",
  blurb: "The hermes-talk panel: dark glass, hairline borders, blue accent.",
  bg: "#101010",
  panel: "#141414",
  fg: "#f5f5f5",
  muted: "#8b8b8b",
  faint: "#2a2a2a",
  border: "#2a2a2a",
  accent: "#3b82f6",
  ok: "#22c55e",
  warn: "#f59e0b",
  bad: "#ef4444",
  info: "#38bdf8",
  lock: "#c084fc",
  orbNear: "#f5f5f5",
  orbFar: "#1c1c1c",
  orbStyle: "lines",
  glow: null,
  roles: { fast: "#f2b24c", small: "#3fc8b4", large: "#a98bf5", council: "#5aa7ff", agent: "#f472b6" },
  providers: { local: "#3fc8b4", anthropic: "#e8a27a", openai: "#9ae6b4", google: "#7aa8ff", groq: "#f2b24c", opencode: "#c4b5fd", multi: "#5aa7ff" },
  planet: "sphere",
  trackDash: "2 5",
  trailStyle: "dots",
  track: 0.55,
  motion: { ...MOTION }
};
var canvas = {
  ...talk,
  name: "canvas",
  label: "Canvas",
  blurb: "The lanes film: navy and ice, rounded cards, and the film's own ice-orb sphere as the voice.",
  // The canvas film's voice was the ice sphere, so this theme pairs with the ice-orb adapter by default.
  orb: "ice-orb",
  bg: "#0a2a3a",
  panel: "#0c2c3c",
  fg: "#f2f7ff",
  muted: "#8fa6ba",
  faint: "#1d4357",
  border: "#24495d",
  accent: "#9fc6ff",
  ok: "#7ccfd8",
  warn: "#e08a5e",
  bad: "#e0675a",
  info: "#cdd9ee",
  lock: "#c6b3ff",
  orbNear: "#ffffff",
  orbFar: "#123649",
  glow: { outer: "#9fc6ff", inner: "#f2f7ff", a: 0.38 },
  roles: { fast: "#7ccfd8", small: "#a9c4f0", large: "#e7c08f", council: "#e0875a", agent: "#c6b3ff" },
  providers: { local: "#7ccfd8", anthropic: "#e7c08f", openai: "#a8e6cf", google: "#a9c4f0", groq: "#f0d58c", opencode: "#c6b3ff", multi: "#e0875a" },
  track: 0.38,
  motion: { ...MOTION, split: 1.3, trail: 7 }
};
var dash = {
  ...talk,
  name: "dash",
  label: "Dash",
  blurb: "Warm night black, champagne gold light and a cool cyan partner; slow and weighty.",
  bg: "#0c0c0a",
  panel: "#13120f",
  fg: "#ece8df",
  muted: "#a49d8f",
  faint: "#2b2820",
  border: "#2f2b22",
  accent: "#e6cd96",
  ok: "#9fdcc0",
  warn: "#f0c27a",
  bad: "#ef8a76",
  info: "#8fdcec",
  lock: "#c9b8ff",
  orbNear: "#fbf1d6",
  orbFar: "#26221a",
  glow: { outer: "#e6cd96", inner: "#fff4d8", a: 0.26 },
  roles: { fast: "#f0dcae", small: "#8fdcec", large: "#e6cd96", council: "#c9d6ff", agent: "#f3b8a0" },
  providers: { local: "#8fdcec", anthropic: "#f0dcae", openai: "#bfe8d4", google: "#a9c8ff", groq: "#f6e3b4", opencode: "#d6c8ff", multi: "#e6cd96" },
  planet: "gem",
  trackDash: "1 4",
  track: 0.42,
  motion: { split: 1.5, decay: 5.2, freq: 7, trail: 9, trailDt: 0.07, pulse: 4, ease: 0.45 }
};
var glass = {
  ...talk,
  name: "glass",
  label: "Glass",
  blurb: "Frosted panel over a blurred wallpaper, bright rim, soft shadow; springy.",
  bg: "#1b2440",
  panel: "#2a3557",
  fg: "#ffffff",
  muted: "#d3dbef",
  faint: "#5c6a92",
  border: "#7d8bb3",
  accent: "#ffffff",
  ok: "#8ef0c6",
  warn: "#ffd38a",
  bad: "#ff9a9a",
  info: "#a8dcff",
  lock: "#e0c8ff",
  orbNear: "#ffffff",
  orbFar: "#56638c",
  glow: { outer: "#ffffff", inner: "#dfe8ff", a: 0.3 },
  roles: { fast: "#ffd98a", small: "#8ef0d6", large: "#d4b8ff", council: "#9fd0ff", agent: "#ffb3d1" },
  providers: { local: "#8ef0d6", anthropic: "#ffcfa8", openai: "#b8f5c8", google: "#a8c8ff", groq: "#ffe08a", opencode: "#e0c8ff", multi: "#9fd0ff" },
  planet: "glass",
  // A smoked lens behind the orb so its white ink holds contrast over a bright wallpaper.
  orbBackdrop: { color: "#141a3a", a: 0.5 },
  trackDash: "0.1 5.5",
  track: 0.6,
  motion: { split: 1.25, decay: 4.2, freq: 11, trail: 6, trailDt: 0.055, pulse: 5, ease: 0.44 }
};
var terminal = {
  ...talk,
  name: "terminal",
  label: "Terminal",
  blurb: "Talk in a TUI: monospace, box-drawing rail, braille orb, glyph planets; crisp, no overshoot.",
  bg: "#0a0d0b",
  panel: "#0d110e",
  fg: "#d7e3d4",
  muted: "#8a9d8d",
  faint: "#1f2a22",
  border: "#33453a",
  accent: "#87d787",
  ok: "#87d787",
  warn: "#ffd75f",
  bad: "#ff5f5f",
  info: "#5fd7ff",
  lock: "#d787ff",
  orbNear: "#d7ffd7",
  orbFar: "#2a4a33",
  orbStyle: "braille",
  roles: { fast: "#ffd75f", small: "#5fd7af", large: "#af87ff", council: "#5fafff", agent: "#ff87af" },
  providers: { local: "#5fd7af", anthropic: "#ffaf87", openai: "#87d787", google: "#5fafff", groq: "#ffd75f", opencode: "#af87ff", multi: "#5fafff" },
  planet: "glyph",
  trackDash: "1 5",
  trailStyle: "pixels",
  track: 0.5,
  motion: { split: 0.9, decay: 9, freq: 1e-4, trail: 5, trailDt: 0.05, pulse: 8, ease: 0.42 }
};
var paper = {
  ...talk,
  name: "paper",
  label: "Paper",
  blurb: "Light and editorial: ink on warm paper, serif titles, hairlines, muted inks; gentle.",
  bg: "#f3eee4",
  panel: "#fbf8f1",
  fg: "#1f1c17",
  muted: "#655e52",
  faint: "#e2dacb",
  border: "#d6ccba",
  accent: "#a8452c",
  ok: "#3f7a52",
  warn: "#9a5f14",
  bad: "#a8392e",
  info: "#2f6283",
  lock: "#6a4a8c",
  orbNear: "#1f1c17",
  orbFar: "#ddd3c1",
  roles: { fast: "#b06f24", small: "#477a68", large: "#4f5a92", council: "#94475a", agent: "#8a5a9c" },
  providers: { local: "#477a68", anthropic: "#a8452c", openai: "#3f7a52", google: "#2f6283", groq: "#b06f24", opencode: "#6a4a8c", multi: "#94475a" },
  planet: "ink",
  trackDash: "",
  trailStyle: "arc",
  track: 0.45,
  motion: { split: 1.4, decay: 7.5, freq: 3, trail: 8, trailDt: 0.07, pulse: 3.5, ease: 0.45 }
};
var synth = {
  ...talk,
  name: "synth",
  label: "Synth",
  blurb: "Neon night: magenta and cyan, glow strokes, light-streak trails; bouncy and quick.",
  bg: "#0d0221",
  panel: "#150530",
  fg: "#fdf6ff",
  muted: "#c2aee3",
  faint: "#2c1252",
  border: "#47237a",
  accent: "#ff3cac",
  ok: "#4dffc3",
  warn: "#ffc857",
  bad: "#ff4d6d",
  info: "#2de2e6",
  lock: "#c49bff",
  orbNear: "#ffffff",
  orbFar: "#5b1a8a",
  glow: { outer: "#ff3cac", inner: "#2de2e6", a: 0.34 },
  roles: { fast: "#ffe066", small: "#2de2e6", large: "#ff3cac", council: "#9d7bff", agent: "#ff9e4d" },
  providers: { local: "#2de2e6", anthropic: "#ff9e4d", openai: "#4dffc3", google: "#6c9bff", groq: "#ffe066", opencode: "#c49bff", multi: "#9d7bff" },
  planet: "neon",
  trackDash: "3 4",
  trailStyle: "streak",
  track: 0.55,
  motion: { split: 1, decay: 4.5, freq: 13, trail: 10, trailDt: 0.045, pulse: 9, ease: 0.42 }
};
var jarvis = {
  ...talk,
  name: "jarvis",
  label: "Jarvis",
  blurb: "Black, with the Jarvis orb's cyan, violet and mint: soft pastel rules, unhurried motion, and the morphing iridescent orb as the voice.",
  orb: "jarvis-orb",
  // native: the Jarvis design language (mote field, wakes, momentum, glass cards); alert is the orb's own contradiction rose
  jarvis: { look: "demo", native: true, loops: true, alert: "#cc4466", alertText: "#ff8aa6" },
  bg: "#000000",
  panel: "#07080c",
  fg: "#eef6fb",
  muted: "#8a97ab",
  faint: "#151a24",
  border: "#1f2633",
  accent: "#4fd4ee",
  ok: "#7fe8c8",
  warn: "#ffb47a",
  bad: "#ff6a5c",
  info: "#5aa8ff",
  lock: "#a48bff",
  orbNear: "#e6f8ff",
  orbFar: "#141a2c",
  glow: { outer: "#4fd4ee", inner: "#a48bff", a: 0.22 },
  roles: { fast: "#7fe8c8", small: "#4fd4ee", large: "#a48bff", council: "#5aa8ff", agent: "#ffb47a" },
  providers: { local: "#7fe8c8", anthropic: "#ffb47a", openai: "#9ef0c6", google: "#6fb2ff", groq: "#ffd68a", opencode: "#c2b0ff", multi: "#4fd4ee" },
  planet: "sphere",
  trackDash: "1 6",
  trailStyle: "dots",
  track: 0.42,
  // mass: lanes carry momentum, ease in like viscous clay and sag under gravity after sagAfter idle seconds
  motion: { split: 1.3, decay: 7, freq: 5, trail: 8, trailDt: 0.055, pulse: 4, ease: 0.45, mass: true, sagAfter: 6 }
};
var THEMES = { talk, canvas, dash, glass, terminal, paper, synth, jarvis };
var THEME_NAMES = Object.freeze(Object.keys(THEMES));
function theme(t) {
  if (!t) return talk;
  if (typeof t === "string") return THEMES[t] ?? talk;
  if (t.name && THEMES[t.name] === t) return t;
  return { ...talk, ...t, roles: { ...talk.roles, ...t.roles ?? {} }, providers: { ...talk.providers, ...t.providers ?? {} }, motion: { ...MOTION, ...t.motion ?? {} } };
}

// src/elementView.js
var ELEMENT_VIEW = Object.freeze({ w: 160, h: 108 });
var ELEMENT_LOOP = 9.6;
var CLAIMED_SLOW = 2.2;
var W = ELEMENT_VIEW.w;
var H = ELEMENT_VIEW.h;
var L = ELEMENT_LOOP;
var CX = 80;
var CY = 54;
var STILL = /* @__PURE__ */ new Set(["paused", "stale", "blocked", "unknown"]);
var mod = (x, m) => (x % m + m) % m;
var lum = (hex) => {
  const p = parseInt(hex.slice(1), 16);
  return (0.2126 * (p >> 16 & 255) + 0.7152 * (p >> 8 & 255) + 0.0722 * (p & 255)) / 255;
};
var isHex = (c) => typeof c === "string" && /^#[0-9a-f]{6}$/i.test(c);
var hx = (c, fb) => isHex(c) ? c : fb;
function skin(th) {
  const bg = hx(th.bg, "#101010");
  const fg = hx(th.fg, "#f5f5f5");
  const light = lum(bg) > 0.5;
  const base = {
    light,
    bg,
    fg,
    muted: hx(th.muted, mix(fg, bg, 0.45)),
    edge: mix(fg, bg, light ? 0.5 : 0.62),
    edgeW: 0.7,
    edgeOp: 0.85,
    glow: false,
    font: "system-ui,-apple-system,Segoe UI,sans-serif",
    label: 4.6
  };
  switch (th.name) {
    case "canvas":
      return { ...base, edge: mix(hx(th.info, fg), bg, 0.5), edgeW: 0.8 };
    case "dash":
      return { ...base, edge: mix(hx(th.accent, fg), bg, 0.52), edgeW: 0.6 };
    case "glass":
      return { ...base, edge: "#ffffff", edgeW: 0.9, edgeOp: 0.42 };
    case "terminal":
      return { ...base, edge: mix(hx(th.accent, fg), bg, 0.55), edgeW: 0.8, edgeOp: 0.9, font: "ui-monospace,SFMono-Regular,Menlo,monospace", label: 4.3 };
    case "paper":
      return { ...base, edge: mix(fg, bg, 0.55), edgeW: 0.55, edgeOp: 0.9, font: "Georgia,Iowan Old Style,serif", label: 4.8 };
    case "synth":
      return { ...base, edge: mix(hx(th.lock, fg), bg, 0.45), edgeW: 0.8, glow: true };
    case "jarvis":
      return { ...base, edge: mix(hx(th.accent, fg), bg, 0.6), edgeW: 0.55 };
    default:
      return base;
  }
}
function providerHue(th, sk, provider, i) {
  if (provider === "multi") {
    const pal = [th.providers?.anthropic, th.providers?.openai, th.info, th.lock, th.roles?.fast, th.roles?.small, th.providers?.google].filter(isHex);
    return pal.length ? pal[i % pal.length] : sk.fg;
  }
  if (provider === "unknown") return sk.muted;
  if (isHex(th.providers?.[provider])) return th.providers[provider];
  const h = AODL_VISUAL.providers[provider]?.hue ?? AODL_VISUAL.providers.unknown.hue;
  return sk.light ? mix(h, sk.fg, 0.38) : h;
}
var STATE_TONE = { running: "ok", claimed: "warn", paused: "muted", stale: "muted", blocked: "bad", unknown: "muted" };
function tones(th, sk, meta) {
  const acc = sk.light ? mix(meta.accent, sk.fg, 0.35) : mix(meta.accent, hx(th.accent, meta.accent), 0.3);
  return {
    acc,
    ok: hx(th.ok, "#22c55e"),
    warn: hx(th.warn, "#f59e0b"),
    bad: hx(th.bad, "#ef4444"),
    info: hx(th.info, "#38bdf8"),
    lock: hx(th.lock, "#c084fc"),
    muted: sk.muted,
    fg: sk.fg,
    bg: sk.bg,
    accent: hx(th.accent, acc)
  };
}
var BENDS = { craid: { 10: "floor" } };
function pt(F, a) {
  if (typeof a === "number") {
    const p = F.pos[a];
    return { x: p[0], y: p[1], r: p[2] };
  }
  return { x: a.x, y: a.y, r: a.r ?? 0 };
}
function route(F, a, b, bend = 0) {
  const A = pt(F, a);
  const B = pt(F, b);
  let dx = B.x - A.x;
  let dy = B.y - A.y;
  const len = Math.hypot(dx, dy) || 1;
  dx /= len;
  dy /= len;
  if (bend === "floor") {
    const p02 = { x: A.x, y: A.y + A.r + 1 };
    const p12 = { x: B.x, y: B.y + B.r + 1.2 };
    const c2 = { x: (A.x + B.x) / 2, y: 126 };
    return quad(p02, c2, p12);
  }
  const p0 = { x: A.x + dx * (A.r + 1.3), y: A.y + dy * (A.r + 1.3) };
  const p1 = { x: B.x - dx * (B.r + 1.3), y: B.y - dy * (B.r + 1.3) };
  if (!bend) return quad(p0, { x: (p0.x + p1.x) / 2, y: (p0.y + p1.y) / 2 }, p1, true);
  const c = { x: (p0.x + p1.x) / 2 - dy * bend * len, y: (p0.y + p1.y) / 2 + dx * bend * len };
  return quad(p0, c, p1);
}
function quad(p0, c, p1, straight = false) {
  const at = (u) => ({ x: (1 - u) * (1 - u) * p0.x + 2 * (1 - u) * u * c.x + u * u * p1.x, y: (1 - u) * (1 - u) * p0.y + 2 * (1 - u) * u * c.y + u * u * p1.y });
  const d = straight ? `M${n(p0.x)} ${n(p0.y)}L${n(p1.x)} ${n(p1.y)}` : `M${n(p0.x)} ${n(p0.y)}Q${n(c.x)} ${n(c.y)} ${n(p1.x)} ${n(p1.y)}`;
  let tx = p1.x - c.x;
  let ty = p1.y - c.y;
  if (Math.hypot(tx, ty) < 1e-6) {
    tx = p1.x - p0.x;
    ty = p1.y - p0.y;
  }
  const tl = Math.hypot(tx, ty) || 1;
  return { at, d, end: p1, tan: { x: tx / tl, y: ty / tl } };
}
var arrow = (r, c, w, op) => {
  const { end: e, tan: d } = r;
  const b = { x: e.x - d.x * 3.4, y: e.y - d.y * 3.4 };
  return `<path d="M${n(b.x - d.y * 1.9)} ${n(b.y + d.x * 1.9)}L${n(e.x)} ${n(e.y)}L${n(b.x + d.y * 1.9)} ${n(b.y - d.x * 1.9)}" fill="none" stroke="${c}" stroke-width="${n2(w)}" stroke-linecap="round" stroke-linejoin="round" stroke-opacity="${n2(op)}"/>`;
};
var P = (a, b, s, d, tone = "acc", x = {}) => ({ type: "packet", a, b, s, d, tone, arrive: true, ...x });
var R = (node, s, tone = "acc", x = {}) => ({ type: "ring", node, s, d: x.d ?? 0.9, tone, ...x });
var Wk = (node, s, d, tone = "acc") => ({ type: "work", node, s, d, tone });
var SCRIPTS = {
  unknown: () => [],
  solo: () => [
    P({ x: 20, y: 54 }, 0, 0.2, 1.1, "acc"),
    { type: "spin", node: 0, s: 1.4, d: 5.9, revs: 2, tone: "acc" },
    R(0, 7.25, "ok", { d: 1 }),
    P(0, { x: 140, y: 54 }, 7.6, 1.2, "ok", { arrive: false })
  ],
  paired: () => [
    P(0, 1, 0.2, 1.2, "acc", { bend: 0.16 }),
    P(1, 0, 2.6, 1.2, "warn", { bend: 0.16 }),
    P(0, 1, 5, 1.2, "acc", { bend: 0.16 }),
    R(1, 6.4, "ok", { d: 1.1 }),
    P(1, 0, 7.4, 1.2, "ok", { bend: 0.16 })
  ],
  pipeline: () => [
    P(0, 1, 0, 1, "acc"),
    P(1, 2, 1.2, 1, "acc"),
    P(2, 3, 2.4, 1, "acc"),
    R(3, 3.45, "warn"),
    P(3, 2, 3.6, 1, "warn", { bend: -0.55 }),
    P(2, 3, 4.8, 1, "acc"),
    P(3, 4, 6, 1, "ok"),
    P(0, 1, 4.8, 1, "info"),
    P(1, 2, 6, 1, "info"),
    P(2, 3, 7.2, 1, "info"),
    P(3, 4, 8.4, 1, "ok")
  ],
  ring: () => {
    const step = L / 7;
    const out = [];
    for (let i = 0; i < 7; i++) {
      out.push(P(i, (i + 1) % 7, i * step, 1.05, "acc"));
      out.push(P(i, (i + 1) % 7, 4.8 + i * step, 1.05, "info"));
    }
    return out;
  },
  parallel: () => {
    const out = [];
    for (const [s, tone] of [[0.3, "acc"], [5.1, "info"]]) {
      for (let i = 1; i <= 3; i++) {
        out.push(P(0, i, s + (i - 1) * 0.06, 1.2, tone));
        const d = 1.5 + 0.9 * hash(i * 7 + s);
        out.push(Wk(i, s + 1.4, d, tone));
        out.push(R(i, s + 1.4 + d, "ok", { d: 0.8 }));
      }
    }
    return out;
  },
  star: () => {
    const out = [];
    for (let i = 1; i <= 6; i++) {
      const s = 0.2 + (i - 1) * 0.75;
      out.push(P(0, i, s, 0.9, "acc"));
      out.push(P(i, 0, s + 2.9 + 0.35 * hash(i), 0.9, "info", { bend: 0.12 }));
    }
    return out;
  },
  hierarchy: () => {
    const out = [P(0, 1, 0.2, 1, "acc"), P(0, 2, 0.2, 1, "acc")];
    for (const [a, b] of [[1, 3], [1, 4], [2, 5], [2, 6]]) {
      out.push(P(a, b, 1.5, 1, "acc"));
      const d = 1.3 + 0.5 * hash(b * 3);
      out.push(Wk(b, 2.6, d, "acc"));
      out.push(P(b, a, 4.8, 0.9, "ok", { bend: 0.14 }));
    }
    out.push(P(1, 0, 6, 1, "ok", { bend: 0.14 }), P(2, 0, 6, 1, "ok", { bend: 0.14 }), R(0, 7.1, "ok", { d: 1.2, big: true }));
    return out;
  },
  council: () => [
    ...[1, 2, 3, 4].map((i) => P(0, i, 0.2, 1, "acc")),
    P(1, 2, 1.6, 0.9, "lock"),
    P(2, 3, 2.1, 0.9, "lock"),
    P(3, 4, 2.6, 0.9, "lock"),
    P(4, 1, 3.1, 0.9, "lock"),
    P(1, 0, 3.9, 0.9, "ok"),
    P(3, 0, 4.2, 0.9, "ok"),
    P(2, 0, 4.5, 0.9, "ok"),
    P(4, 0, 5.7, 0.9, "muted", { arrive: false }),
    R(0, 5.4, "ok", { d: 1.4, big: true }),
    { type: "lock", s: 5.4, end: 9 }
  ],
  supervisor: (F) => {
    const out = [];
    const ring = [[1, 2], [2, 3], [3, 4], [4, 5], [5, 1]];
    const step = L / 5;
    ring.forEach(([a, b], i) => out.push(P(a, b, i * step, 1.25, "acc")));
    const te = sweepHit(F, 4);
    out.push({ type: "alarm", node: 4, s: te - 1.2, d: 2.1 });
    out.push(P(0, 4, te + 0.15, 0.55, "bad", { beam: true }));
    out.push(R(4, te + 0.75, "ok", { d: 1 }));
    out.push({ type: "sweep", hit: te });
    return out;
  },
  blackboard: () => {
    const out = [];
    for (const [w, readers, s] of [[0, [1, 5], 0.2], [2, [3, 1], 3.4], [4, [5, 3], 6.6]]) {
      out.push(P(w, 6, s, 1, "acc"));
      out.push(R(6, s + 1, "acc", { d: 0.8, slate: true }));
      for (const r of readers) out.push(P(6, r, s + 1.3, 1, "info", { read: true }));
    }
    out.push({ type: "slate", writes: [1.2, 4.4, 7.6], wipe: 9.15 });
    return out;
  },
  marketplace: () => [
    { type: "wave", node: 6, s: 0, d: 1.4 },
    ...[0, 1, 2, 4].map((b, i) => P(b, 6, 1.5 + i * 0.3, 1, "acc")),
    P(6, 2, 3.5, 0.6, "warn", { beam: true }),
    R(2, 4.1, "warn", { d: 0.8 }),
    Wk(2, 4.3, 2, "warn"),
    P(2, 6, 6.6, 0.9, "ok"),
    { type: "settle", node: 6, s: 7.7, d: 1.4 },
    { type: "phases", at: [0, 1.5, 3.5, 4.3, 6.6, 7.7] }
  ],
  cluster: () => {
    const out = [];
    const groups = [[[0, 1, 2], 0.8, 0], [[3, 4, 5], 0.8, 0.4], [[6, 7, 8], 1.2, 0.2]];
    for (const [g, step, off] of groups) {
      const hops = Math.round(L / step);
      for (let k = 0; k < hops; k++) out.push(P(g[k % 3], g[(k + 1) % 3], off + k * step, step * 0.85, "hue", { arrive: false, small: true }));
    }
    out.push(P(2, 6, 2.8, 1.1, "acc", { bridge: true }), R(6, 3.9, "ok", { d: 0.9 }));
    out.push(P(4, 6, 6.4, 1.1, "acc", { bridge: true }), R(6, 7.5, "ok", { d: 0.9, big: true }));
    return out;
  },
  mesh: () => {
    const out = [];
    const paths = [[[0, 2, 4], 0.2, "acc"], [[1, 3, 5], 2.6, "info"], [[5, 0, 3], 5, "lock"], [[4, 1, 2], 7.2, "ok"]];
    for (const [p, s, tone] of paths) for (let i = 0; i < p.length - 1; i++) out.push(P(p[i], p[i + 1], s + i * 1.05, 0.95, tone, { small: i < p.length - 2 }));
    return out;
  },
  swarm: (F) => {
    const out = [];
    const N = F.meta.graph.nodes.length;
    for (let i = 0; i < N; i++) {
      const s = i * (L / N);
      out.push(R(i, s, "acc", { d: 1.1, soft: true }));
      for (const e of F.meta.graph.edges) {
        const j = e[0] === i ? e[1] : e[1] === i ? e[0] : -1;
        if (j < 0) continue;
        out.push(P(i, j, s + 0.1, 0.8, "acc", { half: true, arrive: false, small: true }));
        out.push(R(j, s + 0.85, "acc", { d: 0.7, soft: true, faint: true }));
      }
    }
    return out;
  },
  hybrid: () => [
    P(0, 1, 0.2, 0.75, "lock", { small: true }),
    P(1, 2, 1, 0.75, "lock", { small: true }),
    P(2, 0, 1.8, 0.75, "lock", { small: true }),
    P(2, 3, 2.8, 0.95, "acc"),
    P(3, 4, 3.9, 0.95, "info"),
    P(3, 6, 3.9, 0.95, "info"),
    P(4, 5, 5.1, 0.9, "acc"),
    P(5, 6, 6.1, 0.9, "acc"),
    P(6, 4, 7.1, 0.9, "acc")
  ],
  craid: () => [
    P(0, 1, 0.1, 0.9, "acc"),
    P(1, 2, 1.1, 0.9, "acc"),
    P(1, 3, 1.1, 0.9, "acc"),
    P(2, 4, 2.2, 0.9, "acc"),
    P(3, 4, 2.2, 0.9, "acc"),
    R(4, 3.1, "ok", { d: 0.8 }),
    P(4, 5, 3.3, 0.8, "lock"),
    P(5, 6, 4.2, 0.8, "acc"),
    P(6, 7, 5.1, 0.7, "info", { slate: true }),
    P(6, 8, 5.1, 0.9, "acc"),
    P(8, 9, 6.1, 0.8, "warn"),
    R(9, 6.9, "ok", { d: 1, big: true }),
    P(9, 1, 7.3, 2, "info", { edge: 10, observe: true }),
    { type: "phases", at: [0, 2.2, 4.2, 6, 7.3] }
  ]
};
function sweepHit(F, i) {
  const [x, y] = F.meta.graph.nodes[i];
  const hub = F.meta.graph.nodes[0];
  const a = mod(Math.atan2(y - hub[1], x - hub[0]) + Math.PI / 2, TAU);
  return a / TAU * L;
}
var scriptCache = /* @__PURE__ */ new Map();
function script(F) {
  if (!scriptCache.has(F.meta.id)) scriptCache.set(F.meta.id, Object.freeze((SCRIPTS[F.meta.id] ?? SCRIPTS.unknown)(F).map((e) => Object.freeze({ ...e, s: e.s == null ? e.s : mod(e.s, L) }))));
  return scriptCache.get(F.meta.id);
}
function phase(ev, T, d = ev.d) {
  for (const base of [T, T + L]) {
    const k = (base - ev.s) / d;
    if (k >= 0 && k <= 1) return k;
  }
  return null;
}
var ROLE_GLYPH = { memory: "slate", auction: "diamond", humanGate: "hex", verifier: "tri" };
function glyphShape(kind, x, y, r, attrs) {
  if (kind === "diamond") return `<path d="M${n(x)} ${n(y - r * 1.2)}L${n(x + r * 1.2)} ${n(y)}L${n(x)} ${n(y + r * 1.2)}L${n(x - r * 1.2)} ${n(y)}Z" ${attrs}/>`;
  if (kind === "square") return `<rect x="${n(x - r * 0.88)}" y="${n(y - r * 0.88)}" width="${n(r * 1.76)}" height="${n(r * 1.76)}" ${attrs}/>`;
  if (kind === "slate") return `<rect x="${n(x - r * 1.25)}" y="${n(y - r * 0.9)}" width="${n(r * 2.5)}" height="${n(r * 1.8)}" rx="${n(r * 0.22)}" ${attrs}/>`;
  if (kind === "tri") return `<path d="M${n(x)} ${n(y - r * 1.2)}L${n(x + r * 1.1)} ${n(y + r * 0.8)}L${n(x - r * 1.1)} ${n(y + r * 0.8)}Z" ${attrs}/>`;
  if (kind === "hex") return `<path d="${[0, 1, 2, 3, 4, 5].map((i) => `${i ? "L" : "M"}${n(x + r * 1.08 * Math.cos(Math.PI / 3 * i + Math.PI / 6))} ${n(y + r * 1.08 * Math.sin(Math.PI / 3 * i + Math.PI / 6))}`).join("")}Z" ${attrs}/>`;
  return `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" ${attrs}/>`;
}
function nodeBody(F, i, x, y, r, c) {
  const { th, sk } = F;
  const kind = F.meta.graph.kinds?.[i] ?? "executor";
  const special = ROLE_GLYPH[kind] && kind !== "verifier" ? ROLE_GLYPH[kind] : null;
  const hollow = F.state === "claimed" && i === F.hubIdx;
  if (hollow) {
    return glyphShape(special ?? (th.planet === "glyph" ? "square" : "circle"), x, y, r, `fill="${sk.bg}" stroke="${c}" stroke-width="1.3"`) + glyphShape(special ?? "circle", x, y, r * 0.5, `fill="none" stroke="${c}" stroke-width="0.7" stroke-dasharray="1.4 1.6" stroke-opacity="0.8"`);
  }
  if (special) {
    const fillOp = kind === "memory" ? 0.22 : 0.85;
    const ring = th.planet === "neon" ? glyphShape(special, x, y, r * 1.35, `fill="${c}" fill-opacity="0.16"`) : "";
    return ring + glyphShape(special, x, y, r, `fill="${c}" fill-opacity="${fillOp}" stroke="${kind === "memory" ? c : sk.bg}" stroke-width="${kind === "memory" ? 0.9 : 0.8}"`);
  }
  switch (th.planet) {
    case "glyph":
      return glyphShape(i === F.hubIdx ? "hex" : kind === "verifier" ? "tri" : "square", x, y, r * 0.9, `fill="${c}"`);
    case "ink":
      return `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r + 1.2)}" fill="${hx(th.panel, sk.bg)}" stroke="${c}" stroke-width="0.7"/><circle cx="${n(x)}" cy="${n(y)}" r="${n(r * 0.74)}" fill="${c}"/>`;
    case "gem":
      return `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r + 1.8)}" fill="none" stroke="${c}" stroke-width="0.6" stroke-opacity="0.55"/><circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="${c}" stroke="${sk.bg}" stroke-width="0.8"/><circle cx="${n(x - r * 0.32)}" cy="${n(y - r * 0.32)}" r="${n(r * 0.3)}" fill="#fffaf0" fill-opacity="0.6"/>`;
    case "glass":
      return `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="${c}" fill-opacity="0.72" stroke="#ffffff" stroke-width="0.9" stroke-opacity="0.85"/><path d="M${n(x - r * 0.62)} ${n(y - r * 0.12)}A${n(r * 0.66)} ${n(r * 0.66)} 0 0 1 ${n(x + r * 0.2)} ${n(y - r * 0.64)}" fill="none" stroke="#ffffff" stroke-width="0.9" stroke-linecap="round" stroke-opacity="0.9"/>`;
    case "neon":
      return `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r * 1.9)}" fill="${c}" fill-opacity="0.12"/><circle cx="${n(x)}" cy="${n(y)}" r="${n(r * 1.35)}" fill="${c}" fill-opacity="0.22"/><circle cx="${n(x)}" cy="${n(y)}" r="${n(r * 0.92)}" fill="#ffffff" stroke="${c}" stroke-width="1.5"/>`;
    default:
      return `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="${c}" stroke="${sk.bg}" stroke-width="0.8"/><circle cx="${n(x - r * 0.3)}" cy="${n(y - r * 0.3)}" r="${n(r * 0.33)}" fill="#ffffff" fill-opacity="0.42"/>`;
  }
}
function head(F, x, y, c, op, small) {
  const { th, sk } = F;
  const r = small ? 1.5 : 2.1;
  if (op <= 4e-3) return "";
  if (th.planet === "glyph") return `<rect x="${n(x - r)}" y="${n(y - r)}" width="${n(2 * r)}" height="${n(2 * r)}" fill="${c}" opacity="${n2(op)}"/>`;
  if (th.planet === "neon") return `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r * 2.2)}" fill="${c}" fill-opacity="${n2(0.22 * op)}"/><circle cx="${n(x)}" cy="${n(y)}" r="${n(r * 0.9)}" fill="#ffffff" stroke="${c}" stroke-width="1" opacity="${n2(op)}"/>`;
  if (th.planet === "gem") return `<path d="M${n(x)} ${n(y - r * 1.3)}L${n(x + r * 1.1)} ${n(y)}L${n(x)} ${n(y + r * 1.3)}L${n(x - r * 1.1)} ${n(y)}Z" fill="${c}" stroke="${sk.bg}" stroke-width="0.5" opacity="${n2(op)}"/>`;
  if (th.planet === "glass") return `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="${c}" fill-opacity="0.9" stroke="#ffffff" stroke-width="0.7" opacity="${n2(op)}"/>`;
  return `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="${c}" stroke="${sk.bg}" stroke-width="0.6" opacity="${n2(op)}"/>`;
}
var easeFor = (th) => th.name === "terminal" ? (x) => clamp01(x) : th.name === "paper" ? (x) => eo(x) * 0.35 + io(x) * 0.65 : io;
function packet(F, r, u, dur, c, small, op = 1) {
  const { th } = F;
  const ease = easeFor(th);
  const m = th.motion ?? {};
  const N = Math.max(2, Math.round((m.trail ?? 6) * (0.55 + 0.55 * F.energy)));
  const step = (m.trailDt ?? 0.06) / Math.max(0.2, dur);
  const pts = [];
  for (let i = 0; i <= N; i++) {
    const k = u - i * step;
    if (k < 0) break;
    pts.push(r.at(ease(k)));
  }
  const out = [];
  const style = th.trailStyle ?? "dots";
  if (style === "arc" || style === "streak") {
    for (let i = pts.length - 2; i >= 0; i--) {
      const a = pts[i + 1];
      const b = pts[i];
      const k = 1 - i / (N + 1);
      if (style === "streak") out.push(`<line x1="${n(a.x)}" y1="${n(a.y)}" x2="${n(b.x)}" y2="${n(b.y)}" stroke="${c}" stroke-width="${n2(3.2 * k)}" stroke-linecap="round" stroke-opacity="${n2(0.16 * k * op)}"/>`);
      out.push(`<line x1="${n(a.x)}" y1="${n(a.y)}" x2="${n(b.x)}" y2="${n(b.y)}" stroke="${c}" stroke-width="${n2((style === "streak" ? 1.2 : 1.6) * k + 0.3)}" stroke-linecap="round" stroke-opacity="${n2(0.75 * k * op)}"/>`);
    }
  } else {
    for (let i = pts.length - 1; i >= 1; i--) {
      const p = pts[i];
      const k = 1 - i / (N + 1);
      const rr = (small ? 1.2 : 1.7) * (0.35 + 0.6 * k);
      const a = 0.5 * k * op;
      if (style === "pixels") out.push(`<rect x="${n(p.x - rr)}" y="${n(p.y - rr)}" width="${n(rr * 2)}" height="${n(rr * 2)}" fill="${c}" fill-opacity="${n2(a)}"/>`);
      else out.push(`<circle cx="${n(p.x)}" cy="${n(p.y)}" r="${n(rr)}" fill="${c}" fill-opacity="${n2(a)}"/>`);
    }
  }
  const h = pts[0] ?? r.at(ease(u));
  out.push(head(F, h.x, h.y, c, op, small));
  return out.join("");
}
function ripple(F, x, y, r, k, c, x2 = {}) {
  const m = F.th.motion ?? {};
  const grow = springK(k, m.decay ?? 6.5, Math.min(m.freq ?? 9, 10));
  const R2 = r + (x2.big ? 9 : x2.faint ? 3.5 : 6) * (0.6 + 0.5 * F.energy) * grow;
  const op = (x2.faint ? 0.35 : x2.soft ? 0.55 : 0.85) * (1 - eo(k));
  const w = F.th.planet === "neon" ? 1.4 : F.th.name === "paper" ? 0.6 : 0.9;
  const shape = x2.slate ? "slate" : "circle";
  return glyphShape(shape, x, y, R2, `fill="none" stroke="${c}" stroke-width="${n2(w * (1 - 0.5 * k))}" stroke-opacity="${n2(op)}"`);
}
function label(F, x, y, text, c, size = F.sk.label, anchor = "middle", weight = 500) {
  return `<text x="${n(x)}" y="${n(y)}" font-size="${n(size)}" font-family="${F.sk.font}" font-weight="${weight}" text-anchor="${anchor}" fill="${c}" stroke="${F.sk.bg}" stroke-width="1.4" stroke-opacity="0.85" paint-order="stroke">${esc(text)}</text>`;
}
var toneOf = (F, tone, nodeIdx) => tone === "hue" ? F.cols[nodeIdx] ?? F.T0.acc : F.T0[tone] ?? F.T0.acc;
function renderElement(specOrId, t = 0, o = {}) {
  const spec = normalizeElement(specOrId);
  const th = theme(o.theme);
  const sk = skin(th);
  const meta = spec.meta;
  const g = meta.graph;
  const T0 = tones(th, sk, meta);
  const reduce = Boolean(o.reduce);
  const still = reduce || STILL.has(spec.state) || meta.id === "unknown";
  const speed = spec.state === "claimed" ? 1 / CLAIMED_SLOW : 1;
  const tt = Number.isFinite(t) ? t : 0;
  const T = still ? null : mod(Math.round(mod(tt * speed, L) * 1e6) / 1e6, L);
  const eff = AODL_VISUAL.efforts[spec.effort] ?? AODL_VISUAL.efforts.standard;
  const F = {
    th,
    sk,
    meta,
    spec,
    T0,
    T,
    still,
    reduce,
    state: spec.state,
    energy: eff.energy,
    hubIdx: meta.hub ?? (meta.id === "unknown" ? -1 : 0),
    hasHub: meta.hub != null,
    pos: g.nodes.map((p) => [...p]),
    cols: []
  };
  if (meta.id === "swarm" && T != null) F.pos = F.pos.map(([x, y, r], i) => [x + 1.3 * Math.sin(TAU * (T / L) * (1 + i % 2) + i * 1.7), y + 1.1 * Math.cos(TAU * (T / L) * (2 - i % 2) + i * 2.3), r]);
  F.cols = spec.nodes.map((nd, i) => {
    const c = providerHue(th, sk, nd.provider ?? spec.provider, i);
    return spec.state === "stale" ? mix(c, sk.muted, 0.55) : c;
  });
  const evs = script(F);
  const size = o.size === void 0 ? W : o.size;
  const fluid = size == null || size === "fluid";
  const px = fluid ? 0 : Math.max(16, Number(size) || W);
  const stage = !fluid && px >= 320;
  const labels = Boolean(o.labels);
  const back = [];
  const edges = [];
  const fx = [];
  const bodies = [];
  const top = [];
  envelopes(F, evs, back, top, labels);
  const lit = /* @__PURE__ */ new Map();
  if (T != null) {
    for (const ev of evs) {
      if (ev.type !== "packet") continue;
      const k = phase(ev, T);
      if (k == null) continue;
      const ei = ev.edge ?? edgeIndex(g, ev.a, ev.b);
      if (ei >= 0) lit.set(ei, Math.max(lit.get(ei) ?? 0, Math.sin(Math.PI * k) * (ev.bridge ? 1 : 0.6)));
    }
  }
  const dashedAll = spec.state === "stale" || meta.notInferred || meta.id === "unknown";
  g.edges.forEach(([a, b], ei) => {
    const rel = g.relations?.[ei];
    const r = route(F, a, b, BENDS[meta.id]?.[ei] ?? 0);
    const active = spec.activeEdges.includes(ei);
    const observe = rel === "observation";
    const dash2 = observe ? "3 2.4" : dashedAll ? "2 2.2" : meta.id === "supervisor" && ei < 5 ? "1.2 2" : "";
    const c = observe ? T0.info : active ? T0.acc : sk.edge;
    const w2 = sk.edgeW * (active ? 1.6 : observe ? 1.1 : 1);
    const op = sk.edgeOp * (meta.graph.soft ? 0.6 : 1) * (active ? 1.1 : 1);
    if (sk.glow) edges.push(`<path d="${r.d}" fill="none" stroke="${c}" stroke-width="${n2(w2 * 4)}" stroke-opacity="0.1" stroke-linecap="round"/>`);
    edges.push(`<path d="${r.d}" fill="none" stroke="${c}" stroke-width="${n2(w2)}" stroke-opacity="${n2(Math.min(1, op))}" stroke-linecap="round"${dash2 ? ` stroke-dasharray="${dash2}"` : ""}/>`);
    if (g.directed) edges.push(arrow(r, c, w2, Math.min(1, op)));
    const l = lit.get(ei);
    if (l > 0.01) edges.push(`<path d="${r.d}" fill="none" stroke="${T0.acc}" stroke-width="${n2(w2 + 0.9)}" stroke-opacity="${n2(0.45 * l)}" stroke-linecap="round"${dash2 ? ` stroke-dasharray="${dash2}"` : ""}/>`);
  });
  if (T != null) choreography(F, evs, fx, bodies);
  const halos = [];
  F.pos.forEach(([x, y, r], i) => {
    const c = F.cols[i];
    if (spec.activeNodes.includes(i)) halos.push(`<circle cx="${n(x)}" cy="${n(y)}" r="${n(r + 3.2)}" fill="none" stroke="${T0.acc}" stroke-width="0.9" stroke-opacity="0.85"/>`);
    if (F.hasHub && i === F.hubIdx && T != null && spec.state === "running") {
      const k = Math.max(1, Math.round((th.motion?.pulse ?? 6) / 2));
      const b = 0.5 + 0.5 * Math.sin(TAU * k * (T / L));
      halos.push(`<circle cx="${n(x)}" cy="${n(y)}" r="${n(r + 1.5 + 1.6 * b * F.energy)}" fill="${c}" fill-opacity="${n2(0.08 + 0.1 * b * F.energy)}"/>`);
    }
    bodies.push(`<g class="lk-el-node" data-node="${i}">${nodeBody(F, i, x, y, r, c)}</g>`);
  });
  const orbs = [];
  if (o.showOrbits && meta.id !== "unknown") orbits(F, eff, orbs);
  if (stage && spec.orb && meta.hub != null && o.orbAdapter && typeof o.orbAdapter.marks === "function") {
    const [x, y, r] = F.pos[meta.hub];
    try {
      bodies.push(o.orbAdapter.marks(spec.state === "running" ? "thinking" : "idle", still ? 0 : tt, { cx: x, cy: y, size: r * 2.1, theme: th, reduce: still }));
    } catch {
    }
  }
  if (labels) {
    F.pos.forEach(([x, y, r], i) => {
      const text = spec.nodes[i]?.label;
      if (!text) return;
      const below = meta.id === "craid" && (i === 2 || i === 5) ? -1 : 1;
      const ly = below > 0 ? y + r + sk.label + 1.4 : y - r - 2.4;
      top.push(label(F, x, Math.min(H - 2, ly), text, sk.muted));
    });
  }
  const marks = stateMarks(F, tt, labels && !o.showStatusBadge);
  if (o.showStatusBadge) top.push(badge(F));
  const dim = spec.state === "stale" ? 0.55 : spec.state === "blocked" ? 0.72 : spec.state === "paused" ? 0.9 : 1;
  const w = fluid ? "" : ` width="${px}" height="${Math.round(px * H / W)}"`;
  const title = `${spec.label} (${meta.symbol} ${meta.number}): ${stateLabel(spec.state)}`;
  return `<svg class="lk-el-svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}"${w} role="img" aria-label="${esc(title)}" data-element="${meta.id}" data-state="${spec.state}" data-family="${meta.family}" data-status="${meta.tier}" data-provider="${spec.provider}" data-effort="${spec.effort}"${reduce ? ' data-reduced="true"' : ""}><title>${esc(title)}</title><g class="lk-el-back">${back.join("")}</g><g class="lk-el-graph" opacity="${n2(dim)}"><g class="lk-el-edges">${edges.join("")}</g><g class="lk-el-orbits">${orbs.join("")}</g><g class="lk-el-fx">${fx.join("")}</g>${halos.join("")}<g class="lk-el-nodes">${bodies.join("")}</g></g><g class="lk-el-top">${top.join("")}</g>${marks}</svg>`;
}
function edgeIndex(g, a, b) {
  if (typeof a !== "number" || typeof b !== "number") return -1;
  return g.edges.findIndex(([x, y]) => x === a && y === b || x === b && y === a);
}
var stateLabel = (s) => AODL_VISUAL.runtimeStates[s]?.label ?? "Unspecified";
function choreography(F, evs, fx, bodies) {
  const { T, T0, meta } = F;
  for (const ev of evs) {
    if (ev.type === "packet") {
      const k = phase(ev, T);
      const c = toneOf(F, ev.tone, typeof ev.a === "number" ? ev.a : 0);
      if (k != null) {
        const bend = ev.edge != null ? BENDS[meta.id]?.[ev.edge] ?? 0 : ev.bend ?? 0;
        const r = route(F, ev.a, ev.b, bend);
        if (ev.beam) {
          const e = r.at(eo(k));
          const s = r.at(0);
          fx.push(`<line x1="${n(s.x)}" y1="${n(s.y)}" x2="${n(e.x)}" y2="${n(e.y)}" stroke="${c}" stroke-width="${n2(2.6 * (1 - 0.4 * k))}" stroke-linecap="round" stroke-opacity="${n2(0.18)}"/><line x1="${n(s.x)}" y1="${n(s.y)}" x2="${n(e.x)}" y2="${n(e.y)}" stroke="${c}" stroke-width="1.1" stroke-linecap="round" stroke-opacity="${n2(0.95 - 0.3 * k)}"/>`);
          fx.push(head(F, e.x, e.y, c, 1, false));
        } else if (ev.half) {
          const u = k * 0.55;
          const p = r.at(u);
          fx.push(`<circle cx="${n(p.x)}" cy="${n(p.y)}" r="1.1" fill="${c}" fill-opacity="${n2(0.75 * (1 - k))}"/>`);
        } else {
          if (ev.read) fx.push(`<path d="${r.d}" fill="none" stroke="${c}" stroke-width="0.7" stroke-dasharray="1.2 1.8" stroke-opacity="${n2(0.6 * Math.sin(Math.PI * k))}"/>`);
          fx.push(packet(F, r, k, ev.d, c, ev.small, ev.tone === "muted" ? 0.6 : 1));
        }
      }
      if (ev.arrive !== false && typeof ev.b === "number") {
        const rk = phase({ s: mod(ev.s + ev.d, L) }, T, 0.5 + (F.th.motion?.ease ?? 0.44));
        if (rk != null) {
          const [x, y, r] = F.pos[ev.b];
          const kind = meta.graph.kinds?.[ev.b];
          fx.push(ripple(F, x, y, r, rk, c, { slate: kind === "memory" || ev.slate, soft: ev.small }));
        }
      }
      continue;
    }
    if (ev.type === "ring") {
      const k = phase(ev, T);
      if (k == null) continue;
      const [x, y, r] = F.pos[ev.node];
      fx.push(ripple(F, x, y, r, k, toneOf(F, ev.tone, ev.node), ev));
      continue;
    }
    if (ev.type === "work") {
      const k = phase(ev, T);
      if (k == null) continue;
      const [x, y, r] = F.pos[ev.node];
      const rr = r + 2.6;
      const len = TAU * rr;
      fx.push(`<circle cx="${n(x)}" cy="${n(y)}" r="${n(rr)}" fill="none" stroke="${toneOf(F, ev.tone, ev.node)}" stroke-width="1" stroke-linecap="round" stroke-dasharray="${n2(len * k)} ${n2(len)}" transform="rotate(-90 ${n(x)} ${n(y)})" stroke-opacity="0.9"/>`);
      continue;
    }
    if (ev.type === "spin") {
      const k = phase(ev, T);
      if (k == null) continue;
      const [x, y, r] = F.pos[ev.node];
      const rr = r + 4.2;
      const c = toneOf(F, ev.tone, ev.node);
      const env = Math.min(1, k * 6, (1 - k) * 6);
      const at = (u) => ({ x: x + rr * Math.cos(-Math.PI / 2 + TAU * ev.revs * u), y: y + rr * Math.sin(-Math.PI / 2 + TAU * ev.revs * u) });
      fx.push(`<circle cx="${n(x)}" cy="${n(y)}" r="${n(rr)}" fill="none" stroke="${c}" stroke-width="0.5" stroke-opacity="${n2(0.3 * env)}" stroke-dasharray="1 2.2"/>`);
      fx.push(packet(F, { at }, k, ev.d / ev.revs, c, true, env));
      continue;
    }
    if (ev.type === "alarm") {
      const k = phase(ev, T);
      if (k == null) continue;
      const [x, y, r] = F.pos[ev.node];
      const blink = 0.5 + 0.5 * Math.cos(TAU * 3 * k);
      fx.push(`<circle cx="${n(x)}" cy="${n(y)}" r="${n(r + 2.4)}" fill="${T0.warn}" fill-opacity="${n2(0.12 + 0.18 * blink)}" stroke="${T0.warn}" stroke-width="0.9" stroke-opacity="${n2(0.5 + 0.4 * blink)}"/>`);
      continue;
    }
  }
}
function orbits(F, eff, out) {
  const { spec, meta, T, sk } = F;
  const targets = spec.activeNodes.length ? spec.activeNodes : [meta.hub ?? 0];
  const c = sk.light ? mix(eff.accent, sk.fg, 0.4) : eff.accent;
  for (const i of targets) {
    const [x, y, r] = F.pos[i];
    for (let j = 0; j < eff.orbits; j++) {
      const rx = r + 3.4 + j * 2.4;
      const ry = rx * 0.42;
      const rot = 18 + j * 47;
      out.push(`<ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(rx)}" ry="${n(ry)}" transform="rotate(${rot} ${n(x)} ${n(y)})" fill="none" stroke="${c}" stroke-width="0.5" stroke-opacity="${n2(0.28 + 0.2 * eff.energy)}"/>`);
      const a = T == null ? 0.6 + j * 1.9 : (j % 2 ? -1 : 1) * TAU * (j + 1) * (T / L) + j * 1.9;
      const ex = rx * Math.cos(a);
      const ey = ry * Math.sin(a);
      const rr = rot * Math.PI / 180;
      out.push(`<circle cx="${n(x + ex * Math.cos(rr) - ey * Math.sin(rr))}" cy="${n(y + ex * Math.sin(rr) + ey * Math.cos(rr))}" r="${n(0.8 + 0.7 * eff.energy)}" fill="${c}"/>`);
    }
  }
}
function envelopes(F, evs, back, top, labels) {
  const { meta, T, T0, sk, spec } = F;
  const g = meta.graph;
  const id = meta.id;
  if (id === "unknown") {
    const r = 24;
    const hex = [0, 1, 2, 3, 4, 5].map((i) => `${i ? "L" : "M"}${n(CX + r * Math.cos(Math.PI / 3 * i + Math.PI / 6))} ${n(CY + r * Math.sin(Math.PI / 3 * i + Math.PI / 6))}`).join("") + "Z";
    back.push(`<path d="${hex}" fill="${T0.muted}" fill-opacity="0.05" stroke="${T0.muted}" stroke-width="0.9" stroke-dasharray="2.4 2.4"/>`);
    top.push(label(F, CX, CY + 5, "?", T0.muted, 15, "middle", 600));
    if (labels) top.push(label(F, CX, CY + r + 10, "topology not declared", T0.muted));
    return;
  }
  if (id === "council") {
    const [hx0, hy0] = g.nodes[0];
    const rr = Math.hypot(g.nodes[1][0] - hx0, g.nodes[1][1] - hy0);
    const lock = evs.find((e) => e.type === "lock");
    let k = 0;
    if (T != null && lock) {
      const inLock = T >= lock.s && T < lock.end;
      k = inLock ? Math.min(1, (T - lock.s) / 0.5, (lock.end - T) / 0.6 + 0) : 0;
      if (inLock) {
        const pk = clamp01((T - lock.s) / 1.2);
        back.push(`<circle cx="${n(hx0)}" cy="${n(hy0)}" r="${n(rr + 3 + 7 * eo(pk))}" fill="none" stroke="${T0.ok}" stroke-width="${n2(1.6 * (1 - pk))}" stroke-opacity="${n2(0.8 * (1 - pk))}"/>`);
      }
    }
    back.push(`<circle cx="${n(hx0)}" cy="${n(hy0)}" r="${n(rr)}" fill="none" stroke="${k > 0 ? T0.ok : T0.acc}" stroke-width="${n2(0.8 + 0.6 * k)}" stroke-opacity="${n2(0.32 + 0.5 * k)}"${k > 0.5 ? "" : ' stroke-dasharray="2.2 2.6"'}/>`);
    if (labels) top.push(label(F, hx0 + rr + 2, hy0 - rr + 4, k > 0 ? "quorum locked" : "fan-in: quorum", k > 0 ? T0.ok : T0.muted, F.sk.label, "start"));
    return;
  }
  if (id === "supervisor") {
    const [hx0, hy0] = g.nodes[0];
    const rr = Math.max(...g.nodes.slice(1).map(([x, y]) => Math.hypot(x - hx0, y - hy0))) + 6;
    back.push(`<circle cx="${n(hx0)}" cy="${n(hy0)}" r="${n(rr)}" fill="none" stroke="${T0.info}" stroke-width="0.6" stroke-opacity="0.35" stroke-dasharray="1.2 2.4"/>`);
    if (T != null) {
      const a = -Math.PI / 2 + TAU * (T / L);
      for (let i = 6; i >= 0; i--) {
        const ai = a - i * 0.07;
        back.push(`<line x1="${n(hx0)}" y1="${n(hy0)}" x2="${n(hx0 + rr * Math.cos(ai))}" y2="${n(hy0 + rr * Math.sin(ai))}" stroke="${T0.info}" stroke-width="${i ? 1.6 : 0.8}" stroke-opacity="${n2(i ? 0.06 * (1 - i / 7) : 0.6)}" stroke-linecap="round"/>`);
      }
    }
    if (labels) top.push(label(F, hx0, hy0 + rr + 6 > H - 2 ? H - 2 : hy0 + rr + 6, "observe \xB7 intervene on exception", T0.muted));
    return;
  }
  if (id === "blackboard") {
    const slate = evs.find((e) => e.type === "slate");
    const [x, y, r] = g.nodes[6];
    const lines = T == null ? 2 : slate.writes.filter((w) => T >= w).length;
    const fade = T == null ? 1 : T >= slate.wipe ? 1 - clamp01((T - slate.wipe) / 0.4) : 1;
    for (let i = 0; i < 3; i++) {
      const on = i < lines;
      const ly = y - r * 0.5 + i * r * 0.5;
      const lw = r * (1.4 + 0.6 * hash(i + 3));
      top.push(`<line x1="${n(x - r * 0.95)}" y1="${n(ly)}" x2="${n(x - r * 0.95 + lw)}" y2="${n(ly)}" stroke="${on ? T0.fg : T0.muted}" stroke-width="0.8" stroke-linecap="round" stroke-opacity="${n2(on ? 0.85 * fade : 0.25)}"/>`);
    }
    return;
  }
  if (id === "marketplace") {
    const [x, y, r] = g.nodes[6];
    const ex = Math.max(...g.nodes.slice(0, 6).map(([a]) => Math.abs(a - x))) + 9;
    const ey = Math.max(...g.nodes.slice(0, 6).map(([, b]) => Math.abs(b - y))) + 8;
    back.push(`<ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(ex)}" ry="${n(ey)}" fill="none" stroke="${T0.acc}" stroke-width="0.6" stroke-opacity="0.3" stroke-dasharray="3 3"/>`);
    if (T != null) {
      for (const ev of evs) {
        if (ev.type === "wave") {
          const k = phase(ev, T);
          if (k != null) back.push(`<ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(r + (ex - r) * eo(k))}" ry="${n(r + (ey - r) * eo(k))}" fill="none" stroke="${T0.acc}" stroke-width="${n2(1.4 * (1 - k) + 0.3)}" stroke-opacity="${n2(0.75 * (1 - k))}"/>`);
        }
        if (ev.type === "settle") {
          const k = phase(ev, T);
          if (k != null) top.push(glyphShape("diamond", x, y, r + 2 + 5 * eo(k), `fill="none" stroke="${T0.muted}" stroke-width="0.9" stroke-dasharray="1.6 1.8" stroke-opacity="${n2(0.9 * (1 - k))}"`));
        }
      }
    }
    if (labels) {
      const ph = evs.find((e) => e.type === "phases");
      const names = meta.hotl.auction?.phases ?? [];
      let i = 0;
      if (T != null) {
        for (let j = 0; j < ph.at.length; j++) if (T >= ph.at[j]) i = j;
      }
      const word = T == null ? "auction" : names[i] ?? "";
      top.push(label(F, 5, 8.6, T == null ? "auction phases" : `phase: ${word}${word === "settle" ? " (payment unsupported)" : ""}`, word === "settle" ? T0.muted : T0.acc, F.sk.label, "start", 600));
    }
    return;
  }
  if (id === "cluster") {
    for (const [gi, grp] of [[0, [0, 1, 2]], [1, [3, 4, 5]], [2, [6, 7, 8]]]) {
      const pts = grp.map((i) => g.nodes[i]);
      const cx = pts.reduce((s, p) => s + p[0], 0) / 3;
      const cy = pts.reduce((s, p) => s + p[1], 0) / 3;
      const pad = Math.max(...pts.map((p) => p[2])) + 4.2;
      const c = F.cols[grp[0]];
      const tri = `M${pts.map((p) => `${n(p[0])} ${n(p[1])}`).join("L")}Z`;
      back.push(`<path d="${tri}" fill="${c}" fill-opacity="0.1" stroke="${c}" stroke-opacity="0.1" stroke-width="${n2(pad * 2)}" stroke-linejoin="round"/>`);
      if (labels) top.push(gi === 2 ? label(F, cx + 31, cy + 1.5, "group C", sk.muted) : label(F, cx, Math.min(...pts.map((p) => p[1])) - pad - 1.2, `group ${"ABC"[gi]}`, sk.muted));
    }
    return;
  }
  if (id === "craid") {
    const ph = evs.find((e) => e.type === "phases");
    let cur = -1;
    if (T != null) {
      for (let j = 0; j < ph.at.length; j++) if (T >= ph.at[j]) cur = j;
    }
    g.phases.forEach((p, j) => {
      const [x] = g.nodes[p.node];
      const on2 = cur === j;
      top.push(label(F, x, 11, p.key, on2 ? T0.acc : T0.muted, on2 ? 7.4 : 6.4, "middle", 700));
      if (labels) top.push(label(F, x, 17.5, p.label, on2 ? T0.acc : T0.muted, 4));
    });
    const on = cur === 4;
    if (labels) top.push(label(F, 90, 101, "C \xB7 observation (never dependency)", on ? T0.info : T0.muted, 4.2));
    else top.push(label(F, 90, 99, "C", on ? T0.info : T0.muted, 5.6, "middle", 700));
    return;
  }
  if (id === "swarm" || id === "hybrid") {
    back.push(`<rect x="5" y="5" width="${W - 10}" height="${H - 10}" rx="9" fill="none" stroke="${T0.warn}" stroke-width="0.7" stroke-opacity="0.45" stroke-dasharray="3 3"/>`);
    if (labels) top.push(label(F, W - 9, H - 8, id === "swarm" ? "not inferred \xB7 needs bounded spawn" : "not inferred \xB7 needs explicit kinds", T0.warn, 4.2, "end"));
    return;
  }
  if (id === "solo" && labels) {
    top.push(label(F, 20, 64, "task", T0.muted), label(F, 140, 64, "result", T0.muted));
  }
  if (id === "solo") {
    back.push(`<circle cx="20" cy="54" r="1.6" fill="none" stroke="${T0.muted}" stroke-width="0.6" stroke-opacity="0.6"/><circle cx="140" cy="54" r="1.6" fill="none" stroke="${T0.muted}" stroke-width="0.6" stroke-opacity="0.6"/>`);
    back.push(`<path d="M24 54H${n(80 - g.nodes[0][2] - 2)}M${n(80 + g.nodes[0][2] + 2)} 54H136" stroke="${sk.edge}" stroke-width="${n2(sk.edgeW)}" stroke-opacity="0.45" stroke-dasharray="1.4 2.4"/>`);
  }
  if (id === "pipeline" && labels) top.push(label(F, CX, 92, "retry loops back on a failed check", T0.muted));
  if (id === "hierarchy" && labels) top.push(label(F, CX, 104, "delegate down \xB7 roll up", T0.muted));
}
function stateMarks(F, t, words) {
  const { state, T0, sk } = F;
  const x = W - 10;
  const y = 9;
  if (state === "paused") return `<g class="lk-el-mark" data-mark="pause"><rect x="${n(x - 2.6)}" y="${n(y - 3)}" width="1.7" height="6" rx="0.5" fill="${T0.muted}"/><rect x="${n(x + 0.9)}" y="${n(y - 3)}" width="1.7" height="6" rx="0.5" fill="${T0.muted}"/></g>`;
  if (state === "stale") return `<g class="lk-el-mark" data-mark="expired"><circle cx="${x}" cy="${y}" r="3.4" fill="none" stroke="${T0.muted}" stroke-width="0.8" stroke-dasharray="1.2 1.2"/><path d="M${x} ${n(y - 1.8)}V${y}H${n(x + 1.6)}" fill="none" stroke="${T0.muted}" stroke-width="0.7"/></g>`;
  if (state === "claimed") return `<g class="lk-el-mark" data-mark="hollow"><circle cx="${x}" cy="${y}" r="3" fill="none" stroke="${T0.warn}" stroke-width="1"/></g>`;
  if (state === "blocked") {
    const p = F.reduce ? 0.5 : 0.5 - 0.5 * Math.cos(TAU * t / (L / 2));
    return `<g class="lk-el-mark" data-mark="contain"><rect x="3" y="3" width="${W - 6}" height="${H - 6}" rx="10" fill="${T0.bad}" fill-opacity="${n2(0.03 + 0.04 * p)}" stroke="${T0.bad}" stroke-width="${n2(0.8 + 0.8 * p)}" stroke-opacity="${n2(0.35 + 0.45 * p)}"/><path d="M${n(x)} ${n(y - 3.4)}L${n(x + 3.4)} ${n(y + 2.6)}H${n(x - 3.4)}Z" fill="${T0.bad}"/><path d="M${n(x)} ${n(y - 1)}V${n(y + 0.9)}" stroke="${sk.bg}" stroke-width="0.8"/>` + (words ? label(F, x - 6, y + 2, "blocked", T0.bad, 4.6, "end", 600) : "") + "</g>";
  }
  if (state === "unknown") return `<g class="lk-el-mark" data-mark="unknown"><circle cx="${x}" cy="${y}" r="3" fill="none" stroke="${T0.muted}" stroke-width="0.7" stroke-dasharray="1 1.2"/></g>`;
  return "";
}
function badge(F) {
  const { state, T0 } = F;
  const c = T0[STATE_TONE[state] ?? "muted"];
  return `<g class="lk-el-badge"><circle cx="8" cy="${H - 7.4}" r="1.8" fill="${c}"/>${label(F, 12, H - 5.6, stateLabel(state).toLowerCase(), c, 4.8, "start", 600)}</g>`;
}
var TIER_WORD = { expressible: "expressible", "named-hybrid": "named hybrid", "not-inferred": "not inferred", unspecified: "unspecified" };
var NEEDS = {
  "policies.dynamic.allowed": "dynamic spawn",
  "finite maxChildren": "bounded spawn",
  "finite maxDepth": "bounded spawn",
  "reserved budget": "reserved budget",
  "explicit policies.kinds listing every active pattern": "explicit kinds"
};
function tierTone(th, sk, tier) {
  if (tier === "expressible") return hx(th.ok, sk.fg);
  if (tier === "named-hybrid") return hx(th.lock, sk.fg);
  if (tier === "not-inferred") return hx(th.warn, sk.fg);
  return sk.muted;
}
function elementPills(meta) {
  const out = [];
  if (meta.notInferred) {
    for (const need of [...new Set(meta.hotl.requires.map((r) => NEEDS[r] ?? r))]) out.push({ kind: "needs", text: `needs ${need}` });
    return out;
  }
  if (meta.id === "unknown") return [{ kind: "needs", text: "no class invented" }];
  for (const k of meta.hotl.kinds) out.push({ kind: "kind", text: k });
  if (meta.hotl.fanIn) out.push({ kind: "fanin", text: `fan-in ${meta.hotl.fanIn}` });
  if (meta.payment === "unsupported") out.push({ kind: "needs", text: "payment unsupported" });
  return out;
}
function renderElementCard(specOrId, t = 0, o = {}) {
  const spec = normalizeElement(specOrId);
  const meta = spec.meta;
  const th = theme(o.theme);
  const sk = skin(th);
  const T0 = tones(th, sk, meta);
  const tier = meta.tier;
  const stTone = T0[STATE_TONE[spec.state] ?? "muted"];
  const root = o.root !== false;
  const cls = `${root ? "lk-root " : ""}lk-el-card`;
  const attrs = [
    `class="${cls}"`,
    root ? `data-lk-theme="${esc(th.name)}"` : "",
    `data-element="${meta.id}"`,
    `data-family="${meta.family}"`,
    `data-status="${tier}"`,
    `data-state="${spec.state}"`,
    o.selected ? 'data-selected="true"' : "",
    o.interactive ? `role="button" tabindex="0" aria-pressed="${o.selected ? "true" : "false"}"` : "",
    `style="--lk-el-accent:${T0.acc};--lk-el-status:${tierTone(th, sk, tier)};--lk-el-state:${stTone}"`
  ].filter(Boolean).join(" ");
  const svg = renderElement(spec, t, { ...o, size: o.stageSize ?? null, showStatusBadge: false, labels: Boolean(o.labels) });
  const pills = elementPills(meta).map((p) => `<span class="lk-el-pill" data-kind="${p.kind}">${esc(p.text)}</span>`).join("");
  return `<article ${attrs}><header class="lk-el-head"><span class="lk-el-z">${meta.number}</span><span class="lk-el-sym">${esc(meta.symbol)}</span><span class="lk-el-status" data-status="${tier}"><i></i>${TIER_WORD[tier] ?? tier}</span></header><div class="lk-el-stage">${svg}</div><footer class="lk-el-foot"><h3 class="lk-el-name">${esc(spec.label)}</h3><p class="lk-el-desc">${esc(meta.description)}</p><div class="lk-el-pills">${pills}</div><span class="lk-el-state" data-state="${spec.state}"><i></i>${esc(stateLabel(spec.state))}</span></footer></article>`;
}
function renderElementsTable(listOrOpts, t = 0, opts = {}) {
  const list = Array.isArray(listOrOpts) ? listOrOpts : null;
  const o = list ? opts : { ...listOrOpts ?? {}, ...opts };
  const th = theme(o.theme);
  const defaults = {};
  for (const k of ["state", "provider", "effort"]) if (o[k] != null) defaults[k] = o[k];
  const specs = (list ?? ELEMENT_FAMILIES.flatMap((f) => f.ids)).map((x) => ({ ...defaults, ...typeof x === "string" ? { id: x } : x }));
  if (!list && o.includeUnknown) specs.push({ ...defaults, id: "unknown" });
  const byFam = /* @__PURE__ */ new Map();
  for (const s of specs) {
    const fam = elementMeta(s.id).family;
    if (!byFam.has(fam)) byFam.set(fam, []);
    byFam.get(fam).push(s);
  }
  const fams = [...ELEMENT_FAMILIES, { id: "unknown", label: "Fail closed", blurb: "Undeclared topology: the decoder stays dashed." }];
  const cardOpts = { ...o, theme: th, root: false };
  const blocks = fams.filter((f) => byFam.has(f.id)).map((f) => `<section class="lk-el-family" data-family="${f.id}"><header class="lk-el-fam-head"><h2>${esc(f.label)}</h2><p>${esc(f.blurb)}</p></header><div class="lk-el-grid">${byFam.get(f.id).map((s) => renderElementCard(s, t, { ...cardOpts, selected: o.selected != null && elementMeta(s.id).id === o.selected })).join("")}</div></section>`);
  return `<div class="lk-root lk-el-table" data-lk-theme="${esc(th.name)}">${blocks.join("")}</div>`;
}

// src/mount.js
var reducedMotion = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
function createLoop(draw, { fps = 30, reduce = "auto", now = () => performance.now() / 1e3 } = {}) {
  const t0 = now();
  let raf = 0;
  let lastDraw = -1;
  let seekT = null;
  let pauseAt = null;
  let pausedFor = 0;
  const isReduced = () => reduce === "auto" ? reducedMotion() : Boolean(reduce);
  const clock = () => seekT ?? now() - t0;
  const orbitClock = () => pauseAt != null ? pauseAt : clock() - pausedFor;
  const frame = () => draw(clock(), orbitClock(), isReduced());
  const tick = () => {
    raf = 0;
    if (typeof document !== "undefined" && document.hidden) return;
    const t = clock();
    if (t - lastDraw >= 1 / fps - 2e-3) {
      lastDraw = t;
      frame();
    }
    if (!isReduced() && seekT == null) raf = requestAnimationFrame(tick);
  };
  const start = () => {
    if (!raf) raf = requestAnimationFrame(tick);
  };
  const stop = () => {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
  };
  const onVis = () => {
    if (!document.hidden) start();
  };
  if (typeof document !== "undefined") document.addEventListener("visibilitychange", onVis);
  const cleanups = [];
  return {
    start,
    stop,
    frame,
    clock,
    /** Freeze at t (frame-exact capture); seek(null) resumes the live clock. */
    seek(t) {
      seekT = t;
      pauseAt = null;
      pausedFor = 0;
      if (t == null) start();
      else {
        stop();
        frame();
      }
    },
    /** Pause the planets while the pointer is over `el` (the voice orb keeps moving). */
    hover(el) {
      const enter = () => {
        if (pauseAt == null) pauseAt = orbitClock();
      };
      const leave = () => {
        if (pauseAt != null) {
          pausedFor = clock() - pauseAt;
          pauseAt = null;
        }
      };
      el.addEventListener("pointerenter", enter);
      el.addEventListener("pointerleave", leave);
      cleanups.push(() => {
        el.removeEventListener("pointerenter", enter);
        el.removeEventListener("pointerleave", leave);
      });
    },
    paused: () => pauseAt != null,
    kick() {
      isReduced() || seekT != null ? frame() : start();
    },
    destroy() {
      stop();
      if (typeof document !== "undefined") document.removeEventListener("visibilitychange", onVis);
      cleanups.forEach((f) => f());
    }
  };
}
var setHtml = (el, html, cache, k) => {
  if (cache[k] === html) return;
  cache[k] = html;
  el.innerHTML = html;
};
function mountElementWith(render, el, opts) {
  let th = theme(opts.theme);
  let spec = opts.spec ?? opts.element ?? opts.id ?? "unknown";
  let state = opts.state ?? null;
  const cache = {};
  const asObj = (s) => typeof s === "string" ? { id: s } : s && typeof s === "object" ? s : { id: "unknown" };
  const current = () => state ? { ...asObj(spec), state } : spec;
  el.classList.add("lk-root");
  el.dataset.lkTheme = th.name;
  let loop;
  loop = createLoop((t, orbitT, reduce) => {
    setHtml(el, render(current(), orbitT, { ...opts, theme: th, reduce, root: false, size: opts.size ?? null }), cache, "el");
  }, opts);
  if (opts.hover !== false && typeof el.addEventListener === "function") loop.hover(el);
  loop.start();
  return {
    /** Replace the element spec (an id or `{ id, state, provider, effort, nodes, ... }`). */
    update(next) {
      if (next != null) {
        spec = next;
        if (typeof next === "object" && next.state) state = next.state;
      }
      loop.kick();
    },
    /** Set the observed runtime state: running / claimed / paused / stale / blocked. */
    setState(s) {
      state = s ?? null;
      loop.kick();
    },
    setTheme(name) {
      th = theme(name);
      el.dataset.lkTheme = th.name;
      loop.kick();
    },
    seek: (t) => loop.seek(t),
    get spec() {
      return current();
    },
    destroy() {
      loop.destroy();
      el.innerHTML = "";
    }
  };
}
function mountElement(el, opts = {}) {
  return mountElementWith(renderElement, el, opts);
}
function mountElementCard(el, opts = {}) {
  return mountElementWith(renderElementCard, el, opts);
}
export {
  AODL_GRAPHS,
  AODL_IR_MAP,
  AODL_SOURCE,
  AODL_VISUAL,
  CLAIMED_SLOW,
  CRAID_KINDS,
  ELEMENTS,
  ELEMENT_FAMILIES,
  ELEMENT_IDS,
  ELEMENT_LOOP,
  ELEMENT_STATES,
  ELEMENT_VIEW,
  THEMES,
  THEME_NAMES,
  createLoop,
  elementFromAodl,
  elementMeta,
  elementPills,
  elementSpecFromAodl,
  mountElement,
  mountElementCard,
  normalizeElement,
  ownerOf,
  renderElement,
  renderElementCard,
  renderElementsTable,
  theme
};
