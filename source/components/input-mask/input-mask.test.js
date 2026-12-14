import { beforeAll, beforeEach, DOM, expect, it, suite } from "@olton/latte";

let Metro = null;

beforeAll(async () => {
    await DOM.js.fromFile("./lib/metro.js");
    Metro = await DOM.waitForObject("Metro");
    await DOM.js.fromFile("./source/components/input-mask/input-mask.js");
});

beforeEach(() => {
    document.body.innerHTML = "";
});

suite("Input Mask Component Tests", () => {
    it("places an initial raw value into editable positions", () => {
        document.body.innerHTML = `<input id="test-input-mask" type="text" value="1234567890">`;

        Metro.makePlugin("#test-input-mask", "input-mask", {
            mask: "(___) ___-____",
            maskPattern: "\\d",
        });

        expect(document.querySelector("#test-input-mask").value).toBe("(123) 456-7890");
    });

    it("formats a programmatically assigned value on input", () => {
        document.body.innerHTML = `<input id="test-input-mask" type="text">`;

        Metro.makePlugin("#test-input-mask", "input-mask", {
            mask: "(___) ___-____",
            maskPattern: "\\d",
        });

        const input = document.querySelector("#test-input-mask");
        input.value = "1234567890";
        const Event = input.ownerDocument.defaultView.Event;
        input.dispatchEvent(new Event("input", { bubbles: true }));

        expect(input.value).toBe("(123) 456-7890");
    });

    it("allows Ctrl+V and pastes valid characters into editable positions", () => {
        document.body.innerHTML = `<input id="test-input-mask" type="text">`;

        Metro.makePlugin("#test-input-mask", "input-mask", {
            mask: "(___) ___-____",
            maskPattern: "\\d",
        });

        const input = document.querySelector("#test-input-mask");
        input.setSelectionRange(1, 1);
        const window = input.ownerDocument.defaultView;

        const keydownEvent = new window.KeyboardEvent("keydown", {
            key: "v",
            code: "KeyV",
            ctrlKey: true,
            bubbles: true,
            cancelable: true,
        });
        input.dispatchEvent(keydownEvent);
        expect(keydownEvent.defaultPrevented).toBe(false);

        const pasteEvent = new window.Event("paste", { bubbles: true, cancelable: true });
        Object.defineProperty(pasteEvent, "clipboardData", {
            value: {
                getData: (type) => (type === "text/plain" ? "1234567890" : ""),
            },
        });
        input.dispatchEvent(pasteEvent);

        expect(pasteEvent.defaultPrevented).toBe(true);
        expect(input.value).toBe("(123) 456-7890");
    });
});
