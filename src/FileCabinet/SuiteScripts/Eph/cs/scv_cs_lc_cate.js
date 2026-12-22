/**
 * Nội dung:
 * Key:
 * =======================================================================================
 *  Date                Author                  Description.
 *  26 Nov 2026         Khanh Tran              Init, create file. Default thông tin Landed Cost Category Ms. Hoài (https://app.clickup.com/t/14yhnhmjj98)
 */
/**
 * @NApiVersion 2.1
 * @NScriptType ClientScript
 * @NModuleScope SameAccount
 */
define([
    '../common/scv_common_lc_cate.js',
],
    function (commonLCCate) {
        function fieldChanged(scriptContext) {
            commonLCCate.fieldChanged_DefaultLCCategory(scriptContext);
        }

        return {
            fieldChanged,
        };
    });
