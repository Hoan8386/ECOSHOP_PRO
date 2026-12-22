/**
 * Nội dung:
 * Key:
 * =======================================================================================
 *  Date                Author                  Description.
 *  26 Nov 2026         Khanh Tran              Init, create file. Default thông tin Landed Cost Category Ms. Hoài (https://app.clickup.com/t/14yhnhmjj98)
 */
define(['N/runtime', 'N/search',
    '../cons/scv_cons_search.js',
],
    function (runtime, search,
        constSearch,
    ) {
        const getSublistId = (curRec) => {
            if (['check', 'vendorbill'].includes(curRec.type)) return 'expense';
            if (curRec.type === 'journalentry') return 'line';
            return '';
        };

        const getAccountLCCategory = (arrAccounts) => {
            if (!arrAccounts.length) return [];

            let resultSearch = constSearch.createSearchWithFilter({
                type: search.Type.ACCOUNT,
                filters: [['internalid', 'anyof', arrAccounts]],
                columns: [
                    'internalid',
                    'custrecord_scv_lc_cate',
                ]
            }, []);
            let resultSearchPaged = resultSearch.runPaged({pageSize: 1000});

            return constSearch.fetchResultSearchAllPage(resultSearchPaged, (objSearch, columns) => {
                return constSearch.getObjResultFromSearchByKey(objSearch, columns, [
                    'internalid',
                    'custrecord_scv_lc_cate',
                ]);
            });
        };

        const fieldChanged_DefaultLCCategory = (scriptContext) => {
            let curRec = scriptContext.currentRecord;
            let sublistId = getSublistId(curRec);
            if (!sublistId || scriptContext.sublistId !== sublistId || scriptContext.fieldId !== 'account') return;

            let account = curRec.getCurrentSublistValue({sublistId: sublistId, fieldId: 'account'});
            let category = '';
            if (account) {
                let objAccount = search.lookupFields({
                    type: search.Type.ACCOUNT,
                    id: account,
                    columns: ['custrecord_scv_lc_cate']
                });
                category = objAccount.custrecord_scv_lc_cate?.[0]?.value || '';
            }
            curRec.setCurrentSublistValue({sublistId: sublistId, fieldId: 'custcol_scv_lc_cate', value: category});
        };

        const beforeSubmit_DefaultLCCategory = (scriptContext) => {
            if (runtime.executionContext === runtime.ContextType.USER_INTERFACE) return;
            if (!['create', 'edit'].includes(scriptContext.type)) return;

            let curRec = scriptContext.newRecord;
            let sublistId = getSublistId(curRec);
            if (!sublistId) return;log.error('run-beforeSubmit_DefaultLCCategory')

            let arrAccountId = [];
            let arrLines = [];
            let lineCount = curRec.getLineCount({sublistId: sublistId});
            for (let i = 0; i < lineCount; i++) {
                let account = curRec.getSublistValue({sublistId: sublistId, fieldId: 'account', line: i});
                arrLines.push(account);
                if (account && !arrAccountId.includes(account)) {
                    arrAccountId.push(account);
                }
            }

            let arrDataAccount = getAccountLCCategory(arrAccountId);
            for (let i = 0; i < lineCount; i++) {
                let objAccount = arrDataAccount.find(row => row.internalid == arrLines[i]);
                if (!objAccount) continue;

                let category = objAccount.custrecord_scv_lc_cate || '';
                curRec.setSublistValue({sublistId: sublistId, fieldId: 'custcol_scv_lc_cate', line: i, value: category});
            }
        };

        return {
            fieldChanged_DefaultLCCategory,
            beforeSubmit_DefaultLCCategory,
        };
    });
