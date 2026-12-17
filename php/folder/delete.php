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

    // all or nothing, so a failure cannot leave a half deleted folder
    $removedFiles = [];
    mysqli_begin_transaction($conn);
    try {
        foreach (getAllChildFiles($conn, $storeid) as $child) {
            $result = mysqli_execute_query($conn, "SELECT storeid, name FROM file WHERE storeid = ? AND userid = ?", [$child, $userid]);
            if ($row = mysqli_fetch_assoc($result)) {
                $removedFiles[] = $row;
            }
            mysqli_execute_query($conn, "DELETE FROM file WHERE storeid = ? AND userid = ?", [$child, $userid]);
        }
        foreach (getAllChildNotes($conn, $storeid) as $child) {
            mysqli_execute_query($conn, "DELETE FROM note WHERE storeid = ? AND userid = ?", [$child, $userid]);
        }
        // subfolders come before their parents
        $folders = getAllChildFolders($conn, $storeid);
        $folders[] = $storeid;
        foreach ($folders as $child) {
            mysqli_execute_query($conn, "DELETE FROM folder WHERE storeid = ? AND userid = ?", [$child, $userid]);
        }
        mysqli_commit($conn);
    } catch (mysqli_sql_exception $e) {
        mysqli_rollback($conn);
        error_log($e->getMessage());
        echo JSON_encode(["status" => Ret::Other->value]);
        exit();
    }

    // only after the commit, a file removed from the disk cannot be rolled back
    foreach ($removedFiles as $file) {
        removeStoredFile($userid, $file['storeid'], $file['name']);
    }

    echo json_encode( [ "status" => Ret::Ok->value ] );
