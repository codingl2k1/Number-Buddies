const placeValue = ["place-value", "Tens and ones", "十位和个位"];
const operation = ["operations", "Plus and minus", "分清加减"];
const zero = ["zero", "Zero patterns", "零的规律"];
const doubles = ["doubles", "Use doubles", "借助双倍"];
const adjust = ["adjust", "Round and adjust", "凑整再调整"];
const makeTen = ["ten-bridge", "Make ten", "凑十"];
const useFive = ["anchor-five", "Use five", "借助五"];
const neighbor = ["neighbor", "One step away", "相邻一步"];
const backToTen = ["ten-bridge", "Back to ten", "回到十"];
const keepTheTen = ["place-value", "Keep the ten", "保留整十"];
const throughTen = ["ten-bridge", "Through ten", "分步过十"];
const sameDifference = ["adjust", "Same difference", "差不变"];
const takeFromTen = ["ten-bridge", "Take from ten", "破十"];
const numberPattern = ["steps", "Number pattern", "找规律"];
const guidedPractice = ["steps", "Guided practice", "分步练习"];

const badges = new Map(Object.entries({
  PLACE_VALUE_ADD: placeValue,
  OP_CONTRAST_ADD: operation,
  ZERO_PATTERN_ADD: zero,
  NEAR_DOUBLE: doubles,
  DOUBLE_PLUS_2: doubles,
  PLUS_9_COMPENSATION: adjust,
  MAKE_10_BRIDGE: makeTen,
  MAKE_10_SPLIT: makeTen,
  COMMUTATIVE_FLIP: ["swap", "Swap the numbers", "交换两个数"],
  ANCHOR_TO_5_ADD: useFive,
  NEIGHBOR_STEP_ADD: neighbor,
  OP_CONTRAST_SUB: operation,
  ZERO_OR_SELF_SUB: zero,
  MINUS_1_PATTERN: ["neighbor", "Count back one", "往回数一格"],
  TEEN_TO_TEN_PATTERN: backToTen,
  TEEN_TO_TEN_ADD: backToTen,
  PLACE_VALUE_SUB: placeValue,
  KEEP_THE_TEN_ADD: keepTheTen,
  KEEP_THE_TEN: keepTheTen,
  DOWN_OVER_10: throughTen,
  DOWN_OVER_10_TAIL: throughTen,
  DOWN_OVER_10_SPLIT: throughTen,
  MINUS_10_COMPENSATION: adjust,
  CONSTANT_DIFF_SHIFT: sameDifference,
  HALF_DOUBLE_SUB: ["doubles", "Use halves", "借助一半"],
  TEN_NEIGHBOR: ["ten-bridge", "Use ten", "借助十"],
  CLOSE_DIFF_LADDER: neighbor,
  SUB_COMPLEMENT_PAIR: ["fact-family", "Related facts", "关联算式"],
  SUB_ANCHOR_5: useFive,
  CONTRAST_NEIGHBOR_HIGH: neighbor,
  CONTRAST_NEIGHBOR_LOW: neighbor,
  TAKE_FROM_10: takeFromTen,
  TAKE_FROM_10_SHORT: takeFromTen,
  THINK_ADDITION: ["fact-family", "Think addition", "想加法"],

  STEP_BOTH_UP: numberPattern,
  ADD_SAME_RIGHT: numberPattern,
  DOUBLES_LADDER: ["doubles", "Doubles pattern", "双倍规律"],
  SAME_SUM_COMPENSATION: ["adjust", "Same sum", "和不变"],
  TEN_PLUS_LADDER: ["place-value", "Start with ten", "从十开始"],
  ADD_SKIP_STEP: ["steps", "Skip count", "跳着数"],
  SUB_COUNTDOWN_STEP: ["steps", "Count back", "倒着数"],
  SUB_SAME_RIGHT: numberPattern,
  SUB_SAME_LEFT: numberPattern,
  CONSTANT_DIFF_PATTERN: sameDifference,
  HALVES_LADDER: ["doubles", "Halves pattern", "对半分规律"],
  TEEN_TO_TEN_LADDER: backToTen,
  FACT_FAMILY_TRIAD: ["fact-family", "Fact family", "加减法一家"],

  scaffold: guidedPractice,
  "scaffold-target": guidedPractice,
  pattern: numberPattern,
  confidence: ["sprout", "Warm-up", "热身"],
  "spaced-review": ["review", "Review", "复习"],
  "prereq-boost": ["building-blocks", "Building blocks", "基础练习"],
}));

export function strategyBadgeFor(question) {
  if (!question) return null;
  const {source, scaffoldMeta, patternMeta} = question;
  const id = scaffoldMeta?.strategyId ?? patternMeta?.patternId ?? source;
  const badge = badges.get(id) ?? badges.get(source);
  if (!badge) return null;
  const [name, ...label] = badge;
  const logo = new URL(`./${name}.svg`, import.meta.url).href;
  return {id, logo, label};
}
