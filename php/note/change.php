<?php
    require_once("../inc.php");

    header("Content-Type: application/json; charset=UTF-8");

    $data = JSON_decode(file_get_contents("php://input"), true);

    $userid = $data['userid'];
    $storeid = $data['storeid'];
    $content = $data['content'];

    if(validity($userid, $data['token']) != Ret::Ok->value) {
        echo JSON_encode(["status" => Ret::UserTokenMissmatch->value]);
        exit();
    }

    $sql = "UPDATE note SET content=?, modifiedAt=CURRENT_TIMESTAMP WHERE userid=? AND storeid=?";
    $result = mysqli_execute_query($conn, $sql, [$content, $userid, $storeid]);
    if(!$result) {
        echo JSON_encode(["status" => Ret::Other->value]);
        exit();
    }
    echo JSON_encode(["status" => Ret::Ok->value, "size" => strlen($content), "modifiedAt" => time()]);
