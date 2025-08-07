const { ipcRenderer } = require('electron');

const runBtn = document.getElementById('run-btn');
const statusDiv = document.getElementById('status');
const needleImageFile = 'needle.png'; // 探す画像ファイル名

runBtn.addEventListener('click', () => {
    statusDiv.textContent = 'Pythonエンジンを実行中...';
    statusDiv.className = 'processing';
    // MainプロセスにPythonの実行を依頼する
    ipcRenderer.send('run-python', needleImageFile);
});

// Mainプロセスから正常な結果を受け取った時の処理
ipcRenderer.on('python-result', (event, result) => {
    console.log('Pythonからの結果:', result);
    try {
        const data = JSON.parse(result);
        if (data.success) {
            statusDiv.textContent = `成功！ 画像を中心座標 (${data.x}, ${data.y}) で発見しました。`;
            statusDiv.className = 'success';
        } else {
            statusDiv.textContent = `失敗: ${data.message}`;
            statusDiv.className = 'error';
        }
    } catch (e) {
        statusDiv.textContent = `エラー: Pythonからの戻り値の解析に失敗しました - ${e.message}`;
        statusDiv.className = 'error';
    }
});

// Mainプロセスからエラーを受け取った時の処理
ipcRenderer.on('python-error', (event, error) => {
    console.error('Pythonからのエラー:', error);
    statusDiv.textContent = `Python実行エラー: ${error}`;
    statusDiv.className = 'error';
});
