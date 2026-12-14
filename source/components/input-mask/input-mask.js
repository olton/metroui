((Metro, $) => {
    "use strict";

    let InputMaskDefaultConfig = {
        maskPattern: ".",
        mask: null,
        maskPlaceholder: "_",
        maskEditableStart: 0,
        thresholdInterval: 300,
        onChar: Metro.noop,
        onInputMaskCreate: Metro.noop,
    };

    Metro.inputMaskSetup = (options) => {
        InputMaskDefaultConfig = $.extend({}, InputMaskDefaultConfig, options);
    };

    if (typeof globalThis.metroInputMaskSetup !== "undefined") {
        Metro.inputMaskSetup(globalThis.metroInputMaskSetup);
    }

    Metro.Component("input-mask", {
        init: function (options, elem) {
            this._super(elem, options, InputMaskDefaultConfig, {
                // define instance vars here
                pattern: null,
                mask: "",
                maskArray: [],
                placeholder: "",
                length: 0,
                thresholdTimer: null,
                id: null,
            });
            return this;
        },

        _create: function () {
            this.id = Hooks.useId(this.elem);

            this._createStructure();
            this._createEvents();

            this._fireEvent("input-mask-create");
        },

        _createStructure: function () {
            const o = this.options;

            if (!o.mask) {
                throw new Error("You must provide a pattern for masked input.");
            }

            // if (
            // 	typeof o.maskPlaceholder !== "string" ||
            // 	o.maskPlaceholder.length > 1
            // ) {
            // 	throw new Error(
            // 		"Mask placeholder should be a single character or an empty string.",
            // 	);
            // }

            this.placeholder = o.maskPlaceholder.split("");
            this.mask = `${o.mask}`;
            this.maskArray = this.mask.split("");
            this.pattern = new RegExp(`^${o.maskPattern}+$`);
            this.length = this.mask.length;

            this._showValue();
        },

        _createEvents: function () {
            const that = this;
            const element = this.element;
            const o = this.options;
            const editableStart = o.maskEditableStart;
            const id = this.id;

            const checkEditablePosition = (pos) => {
                if (pos < editableStart) {
                    setPosition(editableStart);
                    return false;
                }
                return true;
            };

            const checkEditableChar = (pos) =>
                pos < that.mask.length && that.placeholder.includes(that.mask.charAt(pos));

            const findNextEditablePosition = (pos) => {
                let i;
                const a = that.maskArray;

                for (i = pos; i <= a.length; i++) {
                    if (that.placeholder.includes(a[i])) {
                        return i;
                    }
                }
                return pos;
            };

            const setPosition = (pos) => {
                that.elem.setSelectionRange(pos, pos);
            };

            const clearThresholdInterval = () => {
                clearInterval(that.thresholdTimer);
                that.thresholdTimer = null;
            };

            element.on(
                "input change",
                function () {
                    this.value = that._formatValue(this.value);
                },
                { ns: id },
            );

            element.on(
                "change",
                function () {
                    if (this.value === "") {
                        this.value = that.mask;
                        setPosition(editableStart);
                    }
                },
                { ns: id },
            );

            element.on(
                "focus click",
                function () {
                    checkEditablePosition(this.selectionStart);
                    setPosition(findNextEditablePosition(this.selectionStart));
                },
                { ns: id },
            );

            element.on(
                "keydown",
                function (e) {
                    const pos = this.selectionStart;
                    const val = this.value;
                    const code = e.code;
                    const key = e.key;

                    if (e.ctrlKey || e.metaKey || e.altKey || (e.shiftKey && code === "Insert")) {
                        return true;
                    }

                    if (code === "ArrowRight" || code === "End" || code === "Tab") {
                        return true;
                    }

                    if (pos >= that.length && ["Backspace", "Home", "ArrowLeft", "ArrowUp"].indexOf(code) === -1) {
                        // Don't move over mask length
                        e.preventDefault();
                    } else if (code === "Home" || code === "ArrowUp") {
                        // Goto editable start position
                        e.preventDefault();
                        setPosition(editableStart);
                    } else if (code === "ArrowLeft") {
                        if (pos - 1 < editableStart) {
                            // Don't move behind a editable start position
                            e.preventDefault();
                        }
                    } else if (code === "Backspace") {
                        e.preventDefault();
                        if (pos - 1 >= editableStart) {
                            if (checkEditableChar(pos - 1)) {
                                if (!that.placeholder.includes(val.charAt(pos - 1))) {
                                    // Replace char if it is not a mask placeholder
                                    this.value = val.substring(0, pos - 1) + that.mask[pos - 1] + val.substring(pos);
                                }
                            }
                            // Move to prev char position
                            setPosition(pos - 1);
                        }
                    } else if (code === "Space") {
                        e.preventDefault();
                        setPosition(pos + 1);
                    } else if (!that.pattern.test(key)) {
                        e.preventDefault();
                    } else {
                        e.preventDefault();
                        if (checkEditableChar(pos)) {
                            this.value =
                                val.substring(0, pos) +
                                (o.onChar === Metro.noop ? key : Metro.utils.exec(o.onChar, [key], this)) +
                                val.substring(pos + 1);
                            setPosition(findNextEditablePosition(pos + 1));
                        }
                    }
                },
                { ns: id },
            );

            element.on(
                "paste",
                function (e) {
                    if (!e.clipboardData) {
                        return;
                    }

                    e.preventDefault();

                    const pastedText = e.clipboardData.getData("text/plain") || e.clipboardData.getData("text");
                    const selectionStart = this.selectionStart;
                    const selectionEnd = this.selectionEnd;
                    const value = this.value.split("");
                    const originalValue = this.value;
                    let pos = Math.max(selectionStart, editableStart);

                    for (let i = Math.max(selectionStart, editableStart); i < selectionEnd; i++) {
                        if (checkEditableChar(i)) {
                            value[i] = that.mask[i];
                        }
                    }

                    for (const char of pastedText) {
                        let matchedLiteral = false;

                        while (pos < that.length && !checkEditableChar(pos)) {
                            if (char === that.mask[pos]) {
                                pos++;
                                matchedLiteral = true;
                                break;
                            }
                            pos++;
                        }

                        if (matchedLiteral) {
                            continue;
                        }

                        if (pos >= that.length) {
                            break;
                        }

                        if (that.pattern.test(char)) {
                            value[pos] = o.onChar === Metro.noop ? char : Metro.utils.exec(o.onChar, [char], this);
                            pos = findNextEditablePosition(pos + 1);
                        }
                    }

                    this.value = value.join("");
                    setPosition(findNextEditablePosition(pos));

                    if (this.value !== originalValue) {
                        element.trigger("input");
                    }
                },
                { ns: id },
            );

            element.on(
                "keyup",
                function () {
                    clearThresholdInterval();

                    that.thresholdTimer = setInterval(() => {
                        clearThresholdInterval();
                        setPosition(findNextEditablePosition(this.selectionStart));
                    }, o.thresholdInterval);
                },
                { ns: id },
            );
        },

        _showValue: function () {
            this.elem.value = this._formatValue(this.elem.value);
        },

        _formatValue: function (value) {
            const formattedValue = this.maskArray.slice();
            let position = 0;

            for (const char of value) {
                while (position < this.length) {
                    if (!this.placeholder.includes(this.mask[position])) {
                        if (char === this.mask[position]) {
                            position++;
                            break;
                        }
                        position++;
                        continue;
                    }

                    if (this.pattern.test(char)) {
                        formattedValue[position] =
                            this.options.onChar === Metro.noop
                                ? char
                                : Metro.utils.exec(this.options.onChar, [char], this.elem);
                        position++;
                    }
                    break;
                }
            }

            return formattedValue.join("");
        },

        destroy: function () {
            const element = this.element;
            const id = this.id;

            element.off("change", { ns: id });
            element.off("input", { ns: id });
            element.off("focus", { ns: id });
            element.off("click", { ns: id });
            element.off("keydown", { ns: id });
            element.off("paste", { ns: id });
            element.off("keyup", { ns: id });

            return element;
        },
    });
})(Metro, Dom);
