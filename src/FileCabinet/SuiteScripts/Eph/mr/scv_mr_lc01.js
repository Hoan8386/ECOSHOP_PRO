/**
 * Nội dung: LC01 - Estimated Landed Cost (Schedule theo Container No)
 * Deploy: customdeploy_scv_mr_lc01 (manual, chạy qua Queue Job từ Suitelet LC01), customdeploy_scv_mr_lc01_sch (schedule hằng ngày)
 * =======================================================================================
 *  Date                Author                  Description
 *  08 Dec 2026         Huy Pham                Init & create file. FDD LC01 v2 - Estimated Landed Cost chạy schedule theo Container No, from ms.Hoài(https://app.clickup.com/t/3773072/14yhnhmjxpp)
 */
/**
 * @NApiVersion 2.1
 * @NScriptType MapReduceScript
 */
define([
	'N/runtime',
	'../common/scv_common_lc01.js',
	'../cons/scv_cons_format.js',
	'../cons/scv_cons_queue_job.js',
],
	(
		runtime,
		commonLC01,
		constFormat,
		constQueueJob,
	) => {
		/**
		 * Chỉ có tác dụng khi chạy qua Queue Job (deploy manual), deploy schedule không có Queue Job đang Processing
		 */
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
		 * B1 - SS00: danh sách Container cần chạy
		 * Params Input (custscript_scv_mr_lc01_params): JSON {fileSubmitId} từ Suitelet LC01, file chứa {custpage_subsidiary, custpage_cont_no}
		 * Trống (deploy schedule) => toàn bộ SS00
		 * @returns [{cont_no, item_receipts, trigger}]
		 */
		const getInputData = (inputContext) => {
			let arrResult = [];

			try{
				let paramsInput = runtime.getCurrentScript().getParameter({name: "custscript_scv_mr_lc01_params"});
				paramsInput = !!paramsInput ? JSON.parse(paramsInput) : {};

				let params = !!paramsInput.fileSubmitId ? commonLC01.getDataFileSubmit(paramsInput.fileSubmitId) : {};

				arrResult = commonLC01.getDataContainerToRun(params);

				let countItemReceipt = arrResult.reduce((_total, _objCont) => _total + _objCont.item_receipts.length, 0);

				updateNote(`Start Date: ${constFormat.formatDateTime(new Date())}\nContainer: ${arrResult.length}, Item Receipt (SS00): ${countItemReceipt}`);
			}
			catch(err){
				log.error("ERROR: Try-Catch-getInputData", err);

				updateNote("Error: " + (err.message || err.toString()));
			}

			return arrResult;
		}

		/**
		 * B2 - B6: tính Estimated Landed Cost theo Container, tách kết quả theo từng Item Receipt
		 * Lỗi => các IR tại SS00 của Container được đánh dấu Est LC Done = F (reduce) để lần chạy sau lấy lại
		 */
		const map = (mapContext) => {
			let objCont = JSON.parse(mapContext.value);

			let arrItemReceipt = [];

			try{
				arrItemReceipt = commonLC01.calcEstLandedCostOfContainer(objCont);
			}
			catch(err){
				log.error("ERROR: Try-Catch-map - " + objCont.cont_no, err);

				arrItemReceipt = objCont.item_receipts.map(_itemReceipt => ({
					item_receipt: _itemReceipt,
					cont_no: objCont.cont_no,
					error: err.message || err.toString(),
				}));
			}

			arrItemReceipt.forEach(_objIR => {
				mapContext.write({key: _objIR.item_receipt, value: _objIR});
			});
		}

		/**
		 * B7 - B8: Landed Cost Application (estimate) -> Landed Cost trên Item Receipt, Est LC Done = T
		 * Lỗi => Est LC Done = F (kể cả IR đã chạy trước đó)
		 */
		const reduce = (reduceContext) => {
			let itemReceiptId = reduceContext.key;
			let objIR = JSON.parse(reduceContext.values[0]);

			try{
				if(!!objIR.error){
					throw new Error(objIR.error);
				}

				commonLC01.setEstLandedCostOfItemReceipt(objIR);
			}
			catch(err){
				log.error("ERROR: Try-Catch-reduce - " + itemReceiptId + " - " + objIR.cont_no, err);

				commonLC01.setEstLCDone(itemReceiptId, false);

				updateNote(`Error: IR ${itemReceiptId} - ${err.message || err.toString()}`);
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
