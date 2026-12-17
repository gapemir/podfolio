<?php
    require_once("../inc.php");

    header("Content-Type: application/json; charset=UTF-8");

    $data = JSON_decode(file_get_contents("php://input"), true);
    if($data["data"][0] != "advertise" && $data["data"][0] != "public") {
        echo JSON_encode(["status" => 1]);
        exit();
    }
    $userid = $data['userid'];

    if(validity($userid, $data['token']) != Ret::Ok->value) {
        echo JSON_encode(["status" => Ret::UserTokenMissmatch->value]);
        exit();
    }

    //update all files in folder
    $children = getAllChildFiles($conn, $data["storeid"]);
    $sql = "UPDATE file SET " . $data["data"][0] . "=" . ($data["data"][1] ? "true" : "false") . " WHERE storeid = ? AND userid = ?";
    foreach ($children as $child) {
        $result = mysqli_execute_query($conn, $sql, [$child, $userid]);
        if(!$result) {
            echo JSON_encode(["status" => Ret::Other->value]);
            exit();
        }
    }

    //update the folder and all folders in it
    $children = getAllChildFolders($conn, $data["storeid"]);
    $children[] = $data["storeid"];
    $sql = "UPDATE folder SET " . $data["data"][0] . "=" . ($data["data"][1] ? "true" : "false") . " WHERE storeid = ? AND userid = ?";
    foreach ($children as $child) {
        $result = mysqli_execute_query($conn, $sql, [$child, $userid]);
        if(!$result) {
            echo JSON_encode(["status" => Ret::Other->value]);
            exit();
        }
    }
    echo JSON_encode(["status" => Ret::Ok->value]);
