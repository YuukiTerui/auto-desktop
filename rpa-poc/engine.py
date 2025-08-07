import cv2
import numpy as np
import pyautogui
import os
import sys
import json

def find_image_on_screen(needle_image_path, confidence=0.8):
    """
    指定された画像（needle）を画面全体（haystack）から探し出す関数。
    結果をJSON形式で標準出力に返す。
    """
    # 1. 検索対象の画像を読み込む
    if not os.path.exists(needle_image_path):
        return {"success": False, "message": f"検索対象の画像 '{needle_image_path}' が見つかりません。"}
    
    try:
        needle_img = cv2.imread(needle_image_path, cv2.IMREAD_UNCHANGED)
        if needle_img is None:
            raise ValueError("画像の読み込みに失敗しました。ファイルが破損しているか、非対応の形式です。")

        # 画像の透明度（アルファチャンネル）を考慮する
        if needle_img.shape[2] == 4:
            mask = needle_img[:,:,3]
            needle_img = needle_img[:,:,:3]
        else:
            mask = None
        
        needle_h, needle_w = needle_img.shape[:2]

        # 2. 画面全体のスクリーンショットを撮る
        haystack_pil = pyautogui.screenshot()
        haystack_np = np.array(haystack_pil)
        haystack_img = cv2.cvtColor(haystack_np, cv2.COLOR_RGB_BGR)

        # 3. テンプレートマッチングを実行
        method = cv2.TM_CCOEFF_NORMED
        result = cv2.matchTemplate(haystack_img, needle_img, method, mask=mask)
        
        # 4. 最も一致度の高い場所を探す
        _, max_val, _, max_loc = cv2.minMaxLoc(result)

        # 5. 一致度が閾値を超えているか確認
        if max_val >= confidence:
            top_left = max_loc
            center_x = top_left[0] + needle_w // 2
            center_y = top_left[1] + needle_h // 2
            return {"success": True, "x": center_x, "y": center_y, "confidence": max_val}
        else:
            return {"success": False, "message": f"画像は見つかりませんでした (一致度: {max_val:.4f})"}
    
    except Exception as e:
        return {"success": False, "message": f"画像認識処理中にエラーが発生しました: {str(e)}"}


if __name__ == "__main__":
    # コマンドライン引数から検索対象の画像パスを取得
    if len(sys.argv) > 1:
        needle_file = sys.argv[1]
    else:
        # 引数がない場合はエラーとして終了
        result = {"success": False, "message": "コマンドライン引数として画像ファイルが指定されていません。"}
        print(json.dumps(result))
        sys.exit(1)

    # 関数を実行し、結果をJSON形式で標準出力に出力
    search_result = find_image_on_screen(needle_file)
    print(json.dumps(search_result))

