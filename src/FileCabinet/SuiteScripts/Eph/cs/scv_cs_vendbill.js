/**
 *  Date                Author                  Description
 *  26 Nov 2026         Hoan Nguyen			    Init, create file. Set Container Number từ Header xuống Line (expense, item) from mrs.Hoài(https://app.clickup.com/t/3773072/14yhnhmjhm0)
 *  18 Dec 2026         Hoan Nguyen			    Set Mandatory theo field Landed Cost Category from mrs.Hoài(https://app.clickup.com/t/3773072/14yhnhmk86g)
 */
/**
 * @NApiVersion 2.1
 * @NScriptType ClientScript
 * @NModuleScope SameAccount
 */
define([
    '../common/scv_common_cont_no.js',
],

function(
    commonContNo,
) {
    function pageInit(scriptContext) {
        let curRec = scriptContext.currentRecord;
        if(scriptContext.mode === 'edit') {
            commonContNo.pageInit_SetEmptyLineContNo(curRec);
        }
    }

    function fieldChanged(scriptContext) {
        try {
            commonContNo.fieldChanged_SetCurLineContNo(scriptContext.currentRecord, scriptContext.fieldId);
        } catch(e) {
            console.error('[scv_cs_vendbill] fieldChanged', e);
        }
    }

    function lineInit(scriptContext) {
        commonContNo.lineInit_SetNewLineContNo(scriptContext.currentRecord, scriptContext.sublistId);
    }

    function validateLine(scriptContext) {
        try {
            commonContNo.validateLine_SetLineContNo(scriptContext.currentRecord, scriptContext.sublistId);
        } catch(e) {
            console.error('[scv_cs_vendbill] validateLine', e);
        }
        return true;
    }

    function saveRecord(scriptContext) {
        return commonContNo.saveRecord_ValidateLineContNo(scriptContext.currentRecord, ['expense', 'item']);
    }

    return {
        pageInit: pageInit,
        fieldChanged: fieldChanged,
        lineInit: lineInit,
        validateLine: validateLine,
        saveRecord: saveRecord,
    };

});
