import { it } from "node:test";
import assert from "node:assert/strict";
import { canTrack, needsAnswer, readChoice, saveChoices } from "./consent";
it("consentimiento: decisiones independientes, caducidad y señal de privacidad", async () => {
  const originalWindow = Object.getOwnPropertyDescriptor(globalThis, "window");
  const originalStorage = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  const originalNavigator = Object.getOwnPropertyDescriptor(globalThis, "navigator");
  const values = new Map<string, string>();
  const events = new EventTarget();
  const navigatorMock = { globalPrivacyControl: false };
  Object.defineProperty(globalThis, "window", { configurable: true, value: { consentAskEverywhere: true, dispatchEvent: events.dispatchEvent.bind(events), gtag: () => {} } });
  Object.defineProperty(globalThis, "localStorage", { configurable: true, value: { getItem: (key: string) => values.get(key) ?? null, setItem: (key: string, value: string) => values.set(key, value) } });
  Object.defineProperty(globalThis, "navigator", { configurable: true, value: navigatorMock });
  try {
    assert.equal(await canTrack("analytics"), false);
    saveChoices({ analytics: "granted", advertising: "denied" });
    assert.equal(await canTrack("analytics"), true);
    assert.equal(await canTrack("advertising"), false);
    assert.equal(await needsAnswer(["analytics", "advertising"]), false);
    values.set("cookie_consent_advertising", JSON.stringify({ choice: "denied", at: Date.now() - 183 * 86400000 - 1000 }));
    assert.equal(await needsAnswer(["advertising"]), true);
    assert.equal(await canTrack("advertising"), false);
    values.set("cookie_consent_analytics", JSON.stringify({ choice: "granted", at: Date.now() - 365 * 86400000 - 1000 }));
    assert.equal(readChoice("analytics"), null);
    navigatorMock.globalPrivacyControl = true;
    saveChoices({ analytics: "granted", advertising: "granted" });
    assert.equal(await canTrack("analytics"), false);
    assert.equal(await canTrack("advertising"), false);
    assert.equal(await needsAnswer(["analytics", "advertising"]), false);
  } finally {
    for (const [key, descriptor] of [["window", originalWindow], ["localStorage", originalStorage], ["navigator", originalNavigator]] as const) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else Reflect.deleteProperty(globalThis, key);
    }
  }
});
