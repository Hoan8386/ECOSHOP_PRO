/**
 *  Date                Author                  Description
 *  26 Nov 2026         Hoan Nguyen			    Init, create file. Set Container Number từ Header xuống Line (expense, item) - TH tích hợp / Import from mrs.Hoài(https://app.clickup.com/t/3773072/14yhnhmjhm0)
 */
/**
 * @NApiVersion 2.1
 * @NScriptType UserEventScript
 */
define([
    'N/runtime',
    '../common/scv_common_cont_no.js',
],
    (
        runtime,
        commonContNo,
    ) => {
        /**
         * Defines the function definition that is executed before record is submitted.
         * @param {Object} scriptContext
         * @param {Record} scriptContext.newRecord - New record
         * @param {Record} scriptContext.oldRecord - Old record
         * @param {string} scriptContext.type - Trigger type; use values from the context.UserEventType enum
         * @since 2015.2
         */
        const beforeSubmit = (scriptContext) => {
            if(runtime.executionContext == runtime.ContextType.USER_INTERFACE) return;
            let tgType = scriptContext.type;
            let newRec = scriptContext.newRecord;
            if(["create", "edit"].includes(tgType)) {
                commonContNo.beforeSubmit_SetAllLineContNo(newRec);
            }
        }

        return {beforeSubmit}

    });
