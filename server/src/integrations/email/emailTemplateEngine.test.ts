import test from "node:test";
import assert from "node:assert/strict";
import { findUnknownVariables, renderEmailTemplate, renderMarkdown } from "./emailTemplateEngine.js";
import { EMAIL_TEMPLATES, exampleValues } from "./emailTemplateDefaults.js";

test("markdown renders images, links and lists", () => {
    const html = renderMarkdown("# Hi\n\n![logo](https://x.test/a.png)\n\n- one\n- **two**\n\n[go](https://x.test)");
    assert.match(html, /<h1>Hi<\/h1>/);
    assert.match(html, /<img src="https:\/\/x\.test\/a\.png" alt="logo"/);
    assert.match(html, /<ul><li>one<\/li><li><strong>two<\/strong><\/li><\/ul>/);
    assert.match(html, /<a href="https:\/\/x\.test">go<\/a>/);
});

test("raw html and unsafe urls are neutralised", () => {
    const html = renderMarkdown("<script>alert(1)</script> [x](javascript:alert(1))");
    assert.doesNotMatch(html, /<script>/);
    assert.doesNotMatch(html, /href="javascript/);
});

test("variable values are escaped and cannot inject markup", () => {
    const out = renderEmailTemplate({ subject: "Hello {{name}}", body: "Hi {{name}}" }, { name: "<b>Bob</b>" });
    assert.equal(out.subject, "Hello <b>Bob</b>");
    assert.match(out.html, /Hi &lt;b&gt;Bob&lt;\/b&gt;/);
    assert.equal(out.text, "Hi <b>Bob</b>");
});

test("block variables are inserted as html and empty ones disappear", () => {
    const out = renderEmailTemplate(
        { subject: "s", body: "{{list}}\n\n{{note}}" },
        { list: { text: "- a", html: "<ul><li>a</li></ul>" }, note: { text: "", html: "" } }
    );
    assert.match(out.html, /<div><ul><li>a<\/li><\/ul><\/div>/);
});

test("unknown variables are reported", () => {
    assert.deepEqual(findUnknownVariables("{{a}} {{b}} {{a}}", ["a"]), ["b"]);
});

test("default templates only use their declared variables and render", () => {
    for (const def of EMAIL_TEMPLATES) {
        const names = def.variables.map((v) => v.name);
        assert.deepEqual(findUnknownVariables(`${def.defaultSubject}\n${def.defaultBody}`, names), [], def.key);
        const out = renderEmailTemplate({ subject: def.defaultSubject, body: def.defaultBody }, exampleValues(def));
        assert.doesNotMatch(out.html, /\{\{/, def.key);
        assert.doesNotMatch(out.subject, /\{\{/, def.key);
    }
});
