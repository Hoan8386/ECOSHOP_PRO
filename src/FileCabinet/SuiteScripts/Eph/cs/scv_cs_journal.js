/**
 *  Date                Author                  Description
 *  18 Dec 2026         Hoan Nguyen			    Init, create file. Set Mandatory theo field Landed Cost Category from mrs.Hoài(https://app.clickup.com/t/3773072/14yhnhmk86g)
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
    function saveRecord(scriptContext) {
        return commonContNo.saveRecord_ValidateLineContNo(scriptContext.currentRecord, ['line']);
    }

    return {
        saveRecord: saveRecord,
    };

});
