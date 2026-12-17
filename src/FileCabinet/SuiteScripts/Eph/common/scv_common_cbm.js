/**
 * Nội dung:
 * Key:
 * =======================================================================================
 *  Date                Author                  Description.
 *  20 Nov 2026         Khanh Tran              Init, create file. Tính Total CBM from Ms. Hoài (https://app.clickup.com/t/14yhnhmja2y)
 */
/**
 * @NApiVersion 2.1
 */
define(['N/runtime',
    '../cons/scv_cons_format.js',
],
    function (runtime,
        constFormat,
    ) {
        const _export = {};

        _export.calcLineTotalCBM = function (curRec, line) {
            let sublistId = 'item';
            let quantity = getSublistData({ curRec, sublistId, line, fieldId: 'quantity' });
            let custcol_scv_cbm_each = getSublistData({ curRec, sublistId, line, fieldId: 'custcol_scv_cbm_each' }) || 0;
            let custcol_scv_total_cbm = quantity * custcol_scv_cbm_each;
            setSublistData({curRec, sublistId, line, fieldId:'custcol_scv_total_cbm', value: constFormat.roundNumber(custcol_scv_total_cbm, 2)});
        };

        _export.beforeSubmit_CalcAllLineTotalCBM = function (curRec) {
            if(runtime.executionContext == runtime.ContextType.USER_INTERFACE) return;
            
            let slItem = 'item';
            let lcItem = curRec.getLineCount({ sublistId: slItem });

            for (let i = 0; i < lcItem; i++) {
                _export.calcLineTotalCBM(curRec, i);
            }

        };

        function getSublistData(options) {
            if (!options.sublistId) return;

            let curRec = options.curRec;
            let sublistId = options.sublistId;
            let fieldId = options.fieldId;
            let line = options.line;

            if (line !== undefined && line !== null) {
                return curRec.getSublistValue({ sublistId: sublistId, fieldId: fieldId, line: line });
            }
            else {
                return curRec.getCurrentSublistValue({ sublistId: sublistId, fieldId: fieldId });
            }
        }

        function setSublistData(options) {
            if (!options.sublistId) return;

            let curRec = options.curRec;
            let sublistId = options.sublistId;
            let fieldId = options.fieldId;
            let line = options.line;
            let value = options.value;
            let ignoreFieldChange = options.ignoreFieldChange || false;

            if (line !== undefined && line !== null) {
                curRec.setSublistValue({ sublistId: sublistId, fieldId: fieldId, line: line, value: value });
            }
            else {
                curRec.setCurrentSublistValue({ sublistId: sublistId, fieldId: fieldId, value: value, ignoreFieldChange: ignoreFieldChange });
            }
        }

        return _export;
    });
