/**
 * @NApiVersion 2.1
 * @NScriptType UserEventScript
 */
define([
    '../common/scv_common_current_user.js',
    '../common/scv_common_purchord.js',
    '../common/scv_common_po_receiptdate.js',
],
    (
        commCurUser,
        commonPurchOrd,
        commonPOReceiptDate,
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
            let oldRec = scriptContext.oldRecord;

            if(["create", "edit"].includes(tgType)) {
                commonPOReceiptDate.beforeSubmit_SetExpiredDate(tgType, newRec, oldRec);
                commCurUser.setCurrentUserEdit(newRec);
                
                commonPurchOrd.beforeSubmit_DefaultRateForFOC(newRec);
                commonPurchOrd.beforeSubmit_CalcRateImaPurPrice(scriptContext);
            }
        }

        /**
         * Defines the function definition that is executed after record is submitted.
         * @param {Object} scriptContext
         * @param {Record} scriptContext.newRecord - New record
         * @param {Record} scriptContext.oldRecord - Old record
         * @param {string} scriptContext.type - Trigger type; use values from the context.UserEventType enum
         * @since 2015.2
         */
        const afterSubmit = (scriptContext) => {

        }

        return {beforeSubmit}

    });
