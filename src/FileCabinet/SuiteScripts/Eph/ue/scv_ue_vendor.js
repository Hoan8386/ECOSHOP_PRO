/**
 * Nội dung:
 * =======================================================================================
 *  Date                Author                  Description
 *  25 Feb 2025         Khanh Tran              Init & create file.
 *  30 Nov 2026         Hoan Nguyen             Kiểm trùng Tax Number / TIN khi Create/Edit Vendor (mọi context: UI, CSV Import, tích hợp) from mrs.Quỳnh (https://app.clickup.com/t/3773072/14yhnhmjkjv)
 */
/**
 * @NApiVersion 2.1
 * @NScriptType UserEventScript
 */
define([
    '../common/scv_common_vendor.js',
],(
    commonVendor,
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
            let isCreate = tgType === scriptContext.UserEventType.CREATE;
            let isEdit = tgType === scriptContext.UserEventType.EDIT;
            if (!isCreate && !isEdit) return;

            commonVendor.beforeSubmit_CheckDuplicateTaxNumberTIN(scriptContext.newRecord, isEdit);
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

        return {
            // beforeLoad,
            beforeSubmit,
            afterSubmit
        }

    });
