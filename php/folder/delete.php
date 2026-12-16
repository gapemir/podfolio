<?php
    require_once("../inc.php");

    header("Content-Type: application/json; charset=UTF-8");

    $data = JSON_decode(file_get_contents("php://input"), true);

    $userid = $data['userid'];
    $storeid = $data['storeid'];
    $token = $data['token'];

    if(validity($userid, $token) != Ret::Ok->value) {
        echo JSON_encode(["status" => Ret::UserTokenMissmatch->value]);
        exit();
    }

    $children = getAllChildFiles($conn, $storeid);
    foreach ($children as $child) {
        $sql = "DELETE FROM file WHERE storeid = ? AND userid = ?";
        $result = mysqli_execute_query($conn, $sql, [$child, $userid]);
        if(!$result) {
            echo JSON_encode(["status" => Ret::Other->value]);
            exit();
        }
    }

    $children = getAllChildFolders($conn, $storeid);
    $children[] = $storeid;
    foreach ($children as $key => $value) {
        $sql = "DELETE FROM folder WHERE storeid = ? AND userid = ?;";
        $result = mysqli_execute_query($conn, $sql, [$value, $userid]);
        if(!$result) {
            echo JSON_encode(["status" => Ret::Other->value]);
            exit();
        }
    }
    
    echo json_encode( [ "status" => Ret::Ok->value ] );
