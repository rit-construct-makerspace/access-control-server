import test from "node:test";
import assert from "node:assert/strict";
import { groupBulkCreditRows, parseBulkCreditCsv } from "./bulkCredit.js";

test("parses rows, an optional header, quotes and commas in reasons", () => {
    const { rows, errors } = parseBulkCreditCsv(
        'email, amount, reason\nA@x.edu, 5, Lab fee\r\n\nb@x.edu, $2.5, "Refund, partial"\n'
    );
    assert.deepEqual(errors, []);
    assert.deepEqual(rows.map((r) => [r.email, r.cents, r.reason]), [
        ["a@x.edu", 500, "Lab fee"],
        ["b@x.edu", 250, "Refund, partial"],
    ]);
});

test("any invalid line is reported with its line number", () => {
    const { errors } = parseBulkCreditCsv("a@x.edu, 5, ok\nnotanemail, 5, hi\nb@x.edu, -3, hi\nc@x.edu, 1\nd@x.edu, 1, ");
    assert.equal(errors.length, 4);
    assert.match(errors[0], /^Line 2/);
    assert.match(errors[1], /^Line 3/);
    assert.match(errors[2], /^Line 4/);
    assert.match(errors[3], /^Line 5/);
});

test("empty csv is an error", () => {
    assert.equal(parseBulkCreditCsv("  \n").errors.length, 1);
});

test("rows for the same email are combined", () => {
    const { rows } = parseBulkCreditCsv("a@x.edu, 5, one\na@x.edu, 1.25, two\nb@x.edu, 1, one");
    const grouped = groupBulkCreditRows(rows);
    assert.equal(grouped.length, 2);
    assert.deepEqual(grouped[0], { email: "a@x.edu", cents: 625, reasons: ["one", "two"] });
});
