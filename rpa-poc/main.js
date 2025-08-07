const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const { spawn } = require('child_process');

function createWindow() {
  const mainWindow = new BrowserWindow({
    width: 800,
    height: 600,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'), // preloadスクリプトを挟むのがよりセキュアですが、PoCのため簡略化
      contextIsolation: false, // PoCのため無効化
      nodeIntegration: true,   // PoCのため有効化
    },
  });

  mainWindow.loadFile('index.html');
  // mainWindow.webContents.openDevTools(); // デバッグ時に使用
}

app.whenReady().then(() => {
  createWindow();

  app.on('activate', function () {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', function () {
  if (process.platform !== 'darwin') app.quit();
});

// Rendererプロセスからの要求を受け取り、Pythonスクリプトを実行する
ipcMain.on('run-python', (event, needleImage) => {
  console.log('Pythonエンジンの実行を開始します:', needleImage);
  
  // poetry run を使用してPythonスクリプトを実行
  const pythonProcess = spawn('poetry', ['run', 'python', 'engine.py', needleImage], {
    cwd: __dirname // main.jsと同じディレクトリでコマンドを実行
  });

  let resultData = '';
  let errorData = '';

  // Pythonからの標準出力を受け取る
  pythonProcess.stdout.on('data', (data) => {
    resultData += data.toString();
  });
  
  // Pythonからの標準エラー出力を受け取る
  pythonProcess.stderr.on('data', (data) => {
    errorData += data.toString();
    console.error(`Python Error: ${data}`);
  });

  // Pythonプロセス終了時の処理
  pythonProcess.on('close', (code) => {
    console.log(`Pythonエンジンが終了しました。終了コード: ${code}`);
    if (code === 0) {
      // 正常終了した場合、結果をRendererプロセスに返す
      event.sender.send('python-result', resultData);
    } else {
      // エラー終了した場合、エラー内容を返す
      event.sender.send('python-error', errorData);
    }
  });
});
