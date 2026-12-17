/**
 *  Date                Author                  Description
 *  13 Oct 2026         Phu Pham			    Init, create file
 *  19 Nov 2026         Huy Pham			    FDD LC01 - Estimated Landed Cost, from ms.Hoài(https://app.clickup.com/t/3773072/14yhnhmja4k)
 *  20 Nov 2026         Khanh Tran	 	        Tính Total CBM trên màn hình Item Receipt IR from Ms. Hoài (https://app.clickup.com/t/14yhnhmja2y)
 *  08 Dec 2026         Huy Pham			    FDD LC01 v2: create => Queue Job chạy Scheduled Script LC01 theo Container No, from ms.Hoài(https://app.clickup.com/t/3773072/14yhnhmjxpp)
 */
/**
 * @NApiVersion 2.1
 * @NScriptType UserEventScript
 */
define([
    '../common/scv_common_po_receiptdate.js',
    '../common/scv_common_lc01.js',
    '../common/scv_common_cbm.js',
],
    (
        commonPOReceiptDate,
        commonLC01,
        commonCBM,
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
            commonLC01.showMessage(scriptContext);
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
                commonCBM.beforeSubmit_CalcAllLineTotalCBM(newRec);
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
            let tgType = scriptContext.type;
            let newRec = scriptContext.newRecord;
            if(["create", "edit", "delete"].includes(tgType)) {
                commonPOReceiptDate.afterSubmit_UpdatePOExpiredDateFromIR(newRec);
            }
            if(["create"].includes(tgType)) {
                //FDD LC01 v2: không tính trực tiếp (setEstimatedLandedCost) mà tạo Queue Job chạy Scheduled Script theo Container No
                commonLC01.createQueueJobEstLandedCost(newRec);
            }
        }

        return {beforeLoad, beforeSubmit, afterSubmit}

    });
