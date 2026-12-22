/**
 *  Date                Author                  Description
 *  18 Dec 2026         Hoan Nguyen			    Init, create file. Set Mandatory theo field Landed Cost Category from mrs.Hoài(https://app.clickup.com/t/3773072/14yhnhmk86g)
 */
/**
 * @NApiVersion 2.1
 * @NScriptType UserEventScript
 */
define([
    '../common/scv_common_cont_no.js',
],
    (
        commonContNo,
    ) => {
        const beforeSubmit = (scriptContext) => {
            let tgType = scriptContext.type;
            let newRec = scriptContext.newRecord;
            if(["create", "edit"].includes(tgType)) {
                commonContNo.beforeSubmit_ValidateLineContNo(newRec, ['line']);
            }
        }

        return {beforeSubmit}

    });
