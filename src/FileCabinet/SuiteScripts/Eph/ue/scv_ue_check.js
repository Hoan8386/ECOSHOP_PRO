/**
 *  Date                Author                  Description
 *  26 Nov 2026         Hoan Nguyen			    Init, create file. Set Container Number từ Header xuống Line (expense, item) - TH tích hợp / Import from mrs.Hoài(https://app.clickup.com/t/3773072/14yhnhmjhm0)
 *  04 Dec 2026         Hoan Nguyen             Add Button 'Expense Report' tại Checks, from mrs.Ngoc(https://app.clickup.com/t/3773072/14yhnhmjt1c)
 *  18 Dec 2026         Hoan Nguyen			    Set Mandatory theo field Landed Cost Category from mrs.Hoài(https://app.clickup.com/t/3773072/14yhnhmk86g)
 */
/**
 * @NApiVersion 2.1
 * @NScriptType UserEventScript
 */
define([
    'N/runtime',
    '../common/scv_common_cont_no.js',
    '../common/scv_common_exprept.js',
],
    (
        runtime,
        commonContNo,
        commonExprept,
    ) => {
        /**
         * Defines the function definition that is executed before record is loaded.
         * @param {Object} scriptContext
         * @param {Record} scriptContext.newRecord - New record
         * @param {string} scriptContext.type - Trigger type; use values from the context.UserEventType enum
         * @param {Form} scriptContext.form - Current form
         * @param {ServletRequest} scriptContext.request - HTTP request information sent from the browser for a client action only.
         * @since 2015.2
         */
        const beforeLoad = (scriptContext) => {
            commonExprept.beforeLoad_AddBtnExpenseReport(scriptContext);
        }

        /**
         * Defines the function definition that is executed before record is submitted.
         * @param {Object} scriptContext
         * @param {Record} scriptContext.newRecord - New record
         * @param {Record} scriptContext.oldRecord - Old record
         * @param {string} scriptContext.type - Trigger type; use values from the context.UserEventType enum
         * @since 2015.2
         */
        const beforeSubmit = (scriptContext) => {
            let tgType = scriptContext.type;
            let newRec = scriptContext.newRecord;
            if(["create", "edit"].includes(tgType)) {
                if(runtime.executionContext != runtime.ContextType.USER_INTERFACE) {
                    commonContNo.beforeSubmit_SetAllLineContNo(newRec);
                }
                commonContNo.beforeSubmit_ValidateLineContNo(newRec, ['expense']);
            }
        }

        return {beforeLoad, beforeSubmit}

    });
