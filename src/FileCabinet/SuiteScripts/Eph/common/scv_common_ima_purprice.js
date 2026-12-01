/**
 * Nội dung:
 * Key:
 * =======================================================================================
 *  Date                Author                  Description
 *  30 Nov 2026         Hoan Nguyen             Init: cảnh báo khi nhập Purchase Price from mrs.Quỳnh(https://app.clickup.com/t/3773072/14yhnhmjjnn)
 */
define([],
    function () {
        const isEmpty = (value) => value === null || value === undefined || value === '';

        const hasExceededDecimals = (value) => {
            if (isEmpty(value)) return false;
            let num = Number(value);
            return Number(num.toFixed(2)) !== num;
        };

        const beforeSubmit_ValidatePurPriceDecimal = (scriptContext) => {
            let newRec = scriptContext.newRecord;
            let purPrice = newRec.getValue({fieldId: 'custrecord_scv_ima_pur_price'});

            if (hasExceededDecimals(purPrice)) {
                throw 'Purchase Price allows a maximum of 2 decimal places. Please re-enter the value (example: 10.25).';
            }
        };

        const validateField_PurPriceDecimal = (scriptContext) => {
            if (scriptContext.sublistId || scriptContext.fieldId !== 'custrecord_scv_ima_pur_price') return true;

            let purPrice = scriptContext.currentRecord.getValue({fieldId: 'custrecord_scv_ima_pur_price'});
            if (hasExceededDecimals(purPrice)) {
                alert('Purchase Price allows a maximum of 2 decimal places. Please re-enter the value (example: 10.25).');
                return false;
            }
            return true;
        };

        const saveRecord_PurPriceDecimal = (scriptContext) => {
            let purPrice = scriptContext.currentRecord.getValue({fieldId: 'custrecord_scv_ima_pur_price'});
            if (hasExceededDecimals(purPrice)) {
                alert('Purchase Price allows a maximum of 2 decimal places. Please re-enter the value (example: 10.25).');
                return false;
            }
            return true;
        };

        return {
            hasExceededDecimals,
            beforeSubmit_ValidatePurPriceDecimal,
            validateField_PurPriceDecimal,
            saveRecord_PurPriceDecimal,
        };
    });
