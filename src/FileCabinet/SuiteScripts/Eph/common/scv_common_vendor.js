/**
 * Nội dung: Kiểm trùng Tax Number / TIN trên Vendor
 * Key:
 * =======================================================================================
 *  Date                Author                  Description.
 *  30 Nov 2026         Hoan Nguyen             Kiểm trùng Tax Number / TIN khi Create/Edit Vendor (mọi context: UI, CSV Import, tích hợp) from mrs.Quỳnh (https://app.clickup.com/t/3773072/14yhnhmjkjv)
 */
define(['N/search'],
    function (search) {
        const FIELD_TAX_NUMBER = 'custentity_scv_tax_number';
        const FIELD_TIN = 'custentitycustentity_ph_tin_vendor';

        const trimValue = (value) => (value === null || value === undefined) ? '' : String(value).trim();

        const findDuplicateVendor = (fieldId, fieldValue, currentId) => {
            let filters = [
                [fieldId, 'is', fieldValue],
                'AND',
                ['isinactive', 'is', 'F'],
            ];
            if (currentId) {
                filters.push('AND', ['internalid', 'noneof', [currentId]]);
            }

            let results = search.create({
                type: search.Type.VENDOR,
                filters: filters,
                columns: ['internalid', 'entityid'],
            }).run().getRange({start: 0, end: 1});

            if (!results || !results.length) return null;
            return {
                internalid: results[0].getValue('internalid'),
                entityid: results[0].getValue('entityid'),
            };
        };

        const buildDuplicateMessage = (taxNumber, dupTaxNumber, tin, dupTin) => {
            if (dupTaxNumber && dupTin) {
                return `Duplicate Tax Number and TIN: Tax Number '${taxNumber}' is already used by Vendor ${dupTaxNumber.entityid} `
                    + `and TIN '${tin}' is already used by Vendor ${dupTin.entityid}. `
                    + `Please use the existing vendor or enter a different Tax Number and TIN.`;
            }
            if (dupTaxNumber) {
                return `Duplicate Tax Number: '${taxNumber}' is already used by Vendor ${dupTaxNumber.entityid}. `
                    + `Please use the existing vendor or enter a different Tax Number.`;
            }
            return `Duplicate TIN: '${tin}' is already used by Vendor ${dupTin.entityid}. `
                + `Please use the existing vendor or enter a different TIN.`;
        };

        const getDuplicateMessage = (rec, currentId) => {
            let taxNumber = trimValue(rec.getValue({fieldId: FIELD_TAX_NUMBER}));
            let tin = trimValue(rec.getValue({fieldId: FIELD_TIN}));

            let dupTaxNumber = taxNumber ? findDuplicateVendor(FIELD_TAX_NUMBER, taxNumber, currentId) : null;
            let dupTin = tin ? findDuplicateVendor(FIELD_TIN, tin, currentId) : null;
            if (!dupTaxNumber && !dupTin) return '';

            return buildDuplicateMessage(taxNumber, dupTaxNumber, tin, dupTin);
        };

        let pageMode = '';

        const pageInit_SetPageMode = (scriptContext) => {
            pageMode = scriptContext.mode;
        };

        const pageInit_CheckDuplicateOnCopy = (scriptContext) => {
            pageMode = scriptContext.mode;
            if (pageMode !== 'copy') return;

            let message = getDuplicateMessage(scriptContext.currentRecord, null);
            if (message) alert(message);
        };

        const saveRecord_CheckDuplicateTaxNumberTIN = (scriptContext) => {
            let curRec = scriptContext.currentRecord;
            let currentId = pageMode === 'edit' ? curRec.id : null;
            let message = getDuplicateMessage(curRec, currentId);
            if (!message) return true;

            alert(message);
            return false;
        };

        const beforeSubmit_CheckDuplicateTaxNumberTIN = (newRec, isEdit) => {
            let message = getDuplicateMessage(newRec, isEdit ? newRec.id : null);
            if (!message) return;
            throw message;
        };

        return {
            pageInit_SetPageMode,
            pageInit_CheckDuplicateOnCopy,
            saveRecord_CheckDuplicateTaxNumberTIN,
            beforeSubmit_CheckDuplicateTaxNumberTIN,
        };
    });
