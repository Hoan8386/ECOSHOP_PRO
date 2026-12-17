/**
 * Nội dung: LC02 - Landed Cost Allocation (Submit)
 * =======================================================================================
 *  Date                Author                  Description
 *  19 Nov 2026         Huy Pham                Init & create file. FDD LC02 - Landed Cost Allocation, from ms.Hoài(https://app.clickup.com/t/3773072/14yhnhmjb1b)
 */
/**
 * @NApiVersion 2.1
 * @NScriptType MapReduceScript
 */
define([
	'N/runtime',
	'../common/scv_common_lc02.js',
	'../cons/scv_cons_format.js',
	'../cons/scv_cons_queue_job.js',
	'../cons/scv_cons_lc_action.js',
],
	(
		runtime,
		commonLC02,
		constFormat,
		constQueueJob,
		constLCAction,
	) => {
		const MSG_MISSING_RATE = "There are missing Import Duty Rate or SST Rate, please recheck data";

		const updateNote = (_note) =>{
			try{
				let curScript = runtime.getCurrentScript();

				constQueueJob.updateNoteQueueJob(curScript.id, curScript.deploymentId, _note);
			}
			catch(err){
				log.error("ERROR: updateNote", err);
			}
		}

		/**
		 * Tính lại phân bổ theo các line Landed Cost Document được chọn
		 * @returns [{subsidiary, item_receipt, tranid, close_period, cost_cates, rows}] : mỗi phần tử là 1 phần của 1 Item Receipt
		 */
		const getInputData = (inputContext) => {
			let arrResult = [];

			try{
				let paramsInput = runtime.getCurrentScript().getParameter({name: "custscript_scv_mr_lc02_params"});
				paramsInput = !!paramsInput ? JSON.parse(paramsInput) : {};

				let params = commonLC02.getDataFileSubmit(paramsInput.fileSubmitId);

				let objResSubmit = commonLC02.getDataSubmit(params);

				let msg_note = "Start Date: " + constFormat.formatDateTime(new Date());
				msg_note += `\nLanded Cost Document: ${objResSubmit.countLCDoc}/${(params.lcDocs || []).length} (lines)`;

				if(objResSubmit.isMissingRate){
					msg_note += "\nError: " + MSG_MISSING_RATE;
				}
				else{
					msg_note += `\nItem Receipt: ${objResSubmit.countItemReceipt}`;

					arrResult = objResSubmit.arrData;
				}

				updateNote(msg_note);
			}
			catch(err){
				log.error("ERROR: Try-Catch-getInputData", err);

				updateNote("Error: " + (err.message || err.toString()));
			}

			return arrResult;
		}

		/**
		 * B1: tạo/cập nhật Landed Cost Application
		 */
		const map = (mapContext) => {
			let objData = JSON.parse(mapContext.value);

			let objRes = {
				success: true,
				msg: "",
				tranid: objData.tranid,
				close_period: objData.close_period,
				cost_cates: objData.cost_cates,
			};

			try{
				commonLC02.setLCApplication({
					subsidiary: objData.subsidiary,
					item_receipt: objData.item_receipt,
					action: commonLC02.getActionByClosePeriod(objData.close_period),
					rows: objData.rows,
				});
			}
			catch(err){
				log.error("ERROR: Try-Catch-map - " + objData.item_receipt, err);

				objRes.success = false;
				objRes.msg = err.message || err.toString();
			}

			mapContext.write({key: objData.item_receipt, value: objRes});
		}

		/**
		 * B2: action = actual => cập nhật Landed Cost vào Item Receipt
		 * Item Receipt có phần bị lỗi ở B1 thì không cập nhật
		 */
		const reduce = (reduceContext) => {
			let itemReceiptId = reduceContext.key;
			let arrRes = reduceContext.values.map(_value => JSON.parse(_value));

			try{
				let objResError = arrRes.find(_objRes => !_objRes.success);
				if(!!objResError){
					throw new Error(objResError.msg);
				}

				let action = commonLC02.getActionByClosePeriod(arrRes[0].close_period);
				if(action != constLCAction.Records.Actual.ID) return;

				commonLC02.setLandedCostToItemReceipt(itemReceiptId, arrRes[0].cost_cates);
			}
			catch(err){
				log.error("ERROR: Try-Catch-reduce - " + itemReceiptId, err);

				updateNote(`Error: ${arrRes[0]?.tranid || itemReceiptId} - ${err.message || err.toString()}`);
			}
		}

		const summarize = (summaryContext) => {
			let curScript = runtime.getCurrentScript();

			if(!!summaryContext.inputSummary.error){
				log.error("ERROR: summarize-input", summaryContext.inputSummary.error);
				updateNote("Error: " + summaryContext.inputSummary.error);
			}

			[summaryContext.mapSummary, summaryContext.reduceSummary].forEach(_stageSummary => {
				_stageSummary.errors.iterator().each((_key, _error) => {
					log.error("ERROR: summarize - " + _key, _error);
					updateNote(`Error: ${_key} - ${_error}`);

					return true;
				});
			});

			//Các job Pending khác là của lần Submit khác => không cancel
			constQueueJob.completeQueueJob(curScript.id, curScript.deploymentId, "End Date: " + constFormat.formatDateTime(new Date()), false);
		}

		return {getInputData, map, reduce, summarize}

	}
);
