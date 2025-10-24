/** @format */

import { describe, it, expect, beforeEach } from "vitest";
import {
  stringAsciiCV,
  stringUtf8CV,
  uintCV,
  bufferCV,
  someCV,
  noneCV,
  principalCV,
} from "@stacks/transactions";

const ERR_NOT_AUTHORIZED = 100;
const ERR_INVALID_SEVERITY = 103;
const ERR_INVALID_ORACLE = 105;
const ERR_ADVICE_ALREADY_EXISTS = 106;
const ERR_ADVICE_NOT_FOUND = 107;
const ERR_RULE_NOT_FOUND = 114;
const ERR_INVALID_CATEGORY = 111;
const ERR_INVALID_DURATION = 112;
const ERR_INVALID_DATA_HASH = 109;
const ERR_INVALID_ADVICE_TEXT = 115;
const ERR_ORACLE_NOT_VERIFIED = 110;

interface SymptomRule {
  category: string;
  severityThreshold: number;
  durationThreshold: number;
  adviceText: string;
  creator: string;
  timestamp: number;
}

interface AdviceRecord {
  user: string;
  symptomId: number;
  adviceText: string;
  dataHash: Buffer;
  oracleData: Buffer;
  timestamp: number;
  ruleId: number;
  severity: number;
}

interface Result<T> {
  ok: boolean;
  value: T;
}

class AdviceGeneratorMock {
  state: {
    oraclePrincipal: string | null;
    ruleCounter: number;
    adviceCounter: number;
    symptomRules: Map<number, SymptomRule>;
    adviceRecords: Map<number, AdviceRecord>;
    userAdviceCount: Map<string, number>;
  } = {
    oraclePrincipal: null,
    ruleCounter: 0,
    adviceCounter: 0,
    symptomRules: new Map(),
    adviceRecords: new Map(),
    userAdviceCount: new Map(),
  };
  blockHeight: number = 0;
  caller: string = "ST1USER";

  constructor() {
    this.reset();
  }

  reset() {
    this.state = {
      oraclePrincipal: null,
      ruleCounter: 0,
      adviceCounter: 0,
      symptomRules: new Map(),
      adviceRecords: new Map(),
      userAdviceCount: new Map(),
    };
    this.blockHeight = 0;
    this.caller = "ST1USER";
  }

  setOraclePrincipal(oracle: string): Result<boolean> {
    if (this.state.oraclePrincipal !== null)
      return { ok: false, value: ERR_NOT_AUTHORIZED };
    this.state.oraclePrincipal = oracle;
    return { ok: true, value: true };
  }

  addSymptomRule(
    category: string,
    severityThreshold: number,
    durationThreshold: number,
    adviceText: string
  ): Result<number> {
    if (!category || category.length > 50)
      return { ok: false, value: ERR_INVALID_CATEGORY };
    if (severityThreshold < 0 || severityThreshold > 10)
      return { ok: false, value: ERR_INVALID_SEVERITY };
    if (durationThreshold <= 0)
      return { ok: false, value: ERR_INVALID_DURATION };
    if (!adviceText || adviceText.length > 200)
      return { ok: false, value: ERR_INVALID_ADVICE_TEXT };
    const ruleId = this.state.ruleCounter;
    this.state.symptomRules.set(ruleId, {
      category,
      severityThreshold,
      durationThreshold,
      adviceText,
      creator: this.caller,
      timestamp: this.blockHeight,
    });
    this.state.ruleCounter++;
    return { ok: true, value: ruleId };
  }

  generateAdvice(
    user: string,
    symptomId: number,
    severity: number,
    dataHash: Buffer,
    oracleData: Buffer,
    ruleId: number
  ): Result<number> {
    if (!this.state.symptomRules.has(ruleId))
      return { ok: false, value: ERR_RULE_NOT_FOUND };
    if (this.state.oraclePrincipal !== this.caller)
      return { ok: false, value: ERR_INVALID_ORACLE };
    if (severity < 0 || severity > 10)
      return { ok: false, value: ERR_INVALID_SEVERITY };
    if (dataHash.length === 0)
      return { ok: false, value: ERR_INVALID_DATA_HASH };
    if (!this.state.oraclePrincipal)
      return { ok: false, value: ERR_ORACLE_NOT_VERIFIED };
    const adviceId = this.state.adviceCounter;
    const rule = this.state.symptomRules.get(ruleId)!;
    this.state.adviceRecords.set(adviceId, {
      user,
      symptomId,
      adviceText: rule.adviceText,
      dataHash,
      oracleData,
      timestamp: this.blockHeight,
      ruleId,
      severity,
    });
    const currentCount = this.state.userAdviceCount.get(user) || 0;
    this.state.userAdviceCount.set(user, currentCount + 1);
    this.state.adviceCounter++;
    return { ok: true, value: adviceId };
  }

  updateAdvice(
    adviceId: number,
    newAdviceText: string,
    newDataHash: Buffer
  ): Result<boolean> {
    const advice = this.state.adviceRecords.get(adviceId);
    if (!advice) return { ok: false, value: ERR_ADVICE_NOT_FOUND };
    if (advice.user !== this.caller)
      return { ok: false, value: ERR_NOT_AUTHORIZED };
    if (!newAdviceText || newAdviceText.length > 200)
      return { ok: false, value: ERR_INVALID_ADVICE_TEXT };
    if (newDataHash.length === 0)
      return { ok: false, value: ERR_INVALID_DATA_HASH };
    this.state.adviceRecords.set(adviceId, {
      ...advice,
      adviceText: newAdviceText,
      dataHash: newDataHash,
      timestamp: this.blockHeight,
    });
    return { ok: true, value: true };
  }

  getRule(ruleId: number): SymptomRule | null {
    return this.state.symptomRules.get(ruleId) || null;
  }

  getAdvice(adviceId: number): AdviceRecord | null {
    return this.state.adviceRecords.get(adviceId) || null;
  }

  getUserAdviceCount(user: string): Result<number> {
    return { ok: true, value: this.state.userAdviceCount.get(user) || 0 };
  }

  getRuleCount(): Result<number> {
    return { ok: true, value: this.state.ruleCounter };
  }

  getAdviceCount(): Result<number> {
    return { ok: true, value: this.state.adviceCounter };
  }
}

describe("AdviceGenerator", () => {
  let contract: AdviceGeneratorMock;

  beforeEach(() => {
    contract = new AdviceGeneratorMock();
    contract.reset();
  });

  it("sets oracle principal successfully", () => {
    const result = contract.setOraclePrincipal("ST2ORACLE");
    expect(result.ok).toBe(true);
    expect(result.value).toBe(true);
    expect(contract.state.oraclePrincipal).toBe("ST2ORACLE");
  });

  it("rejects setting oracle principal twice", () => {
    contract.setOraclePrincipal("ST2ORACLE");
    const result = contract.setOraclePrincipal("ST3ORACLE");
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_NOT_AUTHORIZED);
  });

  it("adds symptom rule successfully", () => {
    const result = contract.addSymptomRule(
      "headache",
      5,
      24,
      "Consult a doctor if persistent"
    );
    expect(result.ok).toBe(true);
    expect(result.value).toBe(0);
    const rule = contract.getRule(0);
    expect(rule?.category).toBe("headache");
    expect(rule?.severityThreshold).toBe(5);
    expect(rule?.durationThreshold).toBe(24);
    expect(rule?.adviceText).toBe("Consult a doctor if persistent");
    expect(rule?.creator).toBe("ST1USER");
  });

  it("rejects invalid category", () => {
    const result = contract.addSymptomRule("", 5, 24, "Consult a doctor");
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_INVALID_CATEGORY);
  });

  it("rejects invalid severity", () => {
    const result = contract.addSymptomRule(
      "headache",
      11,
      24,
      "Consult a doctor"
    );
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_INVALID_SEVERITY);
  });

  it("rejects invalid duration", () => {
    const result = contract.addSymptomRule(
      "headache",
      5,
      0,
      "Consult a doctor"
    );
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_INVALID_DURATION);
  });

  it("rejects invalid advice text", () => {
    const result = contract.addSymptomRule("headache", 5, 24, "");
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_INVALID_ADVICE_TEXT);
  });

  it("generates advice successfully", () => {
    contract.setOraclePrincipal("ST2ORACLE");
    contract.caller = "ST2ORACLE";
    contract.addSymptomRule("fever", 7, 48, "Seek medical attention");
    const result = contract.generateAdvice(
      "ST1USER",
      1,
      8,
      Buffer.from("hash12345678901234567890123456789012"),
      Buffer.from("oracle-data".padEnd(64, "0")),
      0
    );
    expect(result.ok).toBe(true);
    expect(result.value).toBe(0);
    const advice = contract.getAdvice(0);
    expect(advice?.user).toBe("ST1USER");
    expect(advice?.symptomId).toBe(1);
    expect(advice?.adviceText).toBe("Seek medical attention");
    expect(advice?.ruleId).toBe(0);
    expect(advice?.severity).toBe(8);
    expect(contract.getUserAdviceCount("ST1USER").value).toBe(1);
  });

  it("rejects advice generation with invalid oracle", () => {
    contract.setOraclePrincipal("ST2ORACLE");
    contract.caller = "ST3FAKE";
    contract.addSymptomRule("fever", 7, 48, "Seek medical attention");
    const result = contract.generateAdvice(
      "ST1USER",
      1,
      8,
      Buffer.from("hash12345678901234567890123456789012"),
      Buffer.from("oracle-data".padEnd(64, "0")),
      0
    );
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_INVALID_ORACLE);
  });

  it("rejects advice generation with invalid rule", () => {
    contract.setOraclePrincipal("ST2ORACLE");
    contract.caller = "ST2ORACLE";
    const result = contract.generateAdvice(
      "ST1USER",
      1,
      8,
      Buffer.from("hash12345678901234567890123456789012"),
      Buffer.from("oracle-data".padEnd(64, "0")),
      0
    );
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_RULE_NOT_FOUND);
  });

  it("updates advice successfully", () => {
    contract.setOraclePrincipal("ST2ORACLE");
    contract.caller = "ST2ORACLE";
    contract.addSymptomRule("fever", 7, 48, "Seek medical attention");
    contract.generateAdvice(
      "ST1USER",
      1,
      8,
      Buffer.from("hash12345678901234567890123456789012"),
      Buffer.from("oracle-data".padEnd(64, "0")),
      0
    );
    contract.caller = "ST1USER";
    const result = contract.updateAdvice(
      0,
      "Rest and hydrate",
      Buffer.from("newhash1234567890123456789012345678")
    );
    expect(result.ok).toBe(true);
    expect(result.value).toBe(true);
    const advice = contract.getAdvice(0);
    expect(advice?.adviceText).toBe("Rest and hydrate");
  });

  it("rejects update by non-owner", () => {
    contract.setOraclePrincipal("ST2ORACLE");
    contract.caller = "ST2ORACLE";
    contract.addSymptomRule("fever", 7, 48, "Seek medical attention");
    contract.generateAdvice(
      "ST1USER",
      1,
      8,
      Buffer.from("hash12345678901234567890123456789012"),
      Buffer.from("oracle-data".padEnd(64, "0")),
      0
    );
    contract.caller = "ST3FAKE";
    const result = contract.updateAdvice(
      0,
      "Rest and hydrate",
      Buffer.from("newhash1234567890123456789012345678")
    );
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_NOT_AUTHORIZED);
  });

  it("returns correct counts", () => {
    contract.setOraclePrincipal("ST2ORACLE");
    contract.caller = "ST2ORACLE";
    contract.addSymptomRule("fever", 7, 48, "Seek medical attention");
    contract.generateAdvice(
      "ST1USER",
      1,
      8,
      Buffer.from("hash12345678901234567890123456789012"),
      Buffer.from("oracle-data".padEnd(64, "0")),
      0
    );
    expect(contract.getRuleCount().value).toBe(1);
    expect(contract.getAdviceCount().value).toBe(1);
  });

  it("parses Clarity types correctly", () => {
    const category = stringAsciiCV("fever");
    const adviceText = stringUtf8CV("Seek medical attention");
    const severity = uintCV(8);
    expect(category.value).toBe("fever");
    expect(adviceText.value).toBe("Seek medical attention");
    expect(severity.value).toEqual(BigInt(8));
  });
});
